import { create } from 'zustand';
import { pickRoomAwareFlavor } from './behavior/brain';
import { computeSafePetOffset, pickPetFlavorLine } from './behavior/petBrain';
import { Mulberry32 } from './core/rng';
import {
  applyManualNudge,
  catchUpSimulation,
  createInitialSnapshot,
  stepSimulation,
  type SimSnapshot,
  type SimStepParams,
} from './core/simulation';
import {
  createThrottledSnapshotSaver,
  loadSimSnapshot,
} from './persistence';
import { NUDGE_CYCLE } from './scheduler';
import type {
  FollowTarget,
  ResidentState,
  TimeMode,
  WeatherData,
} from './types';
import { findAnchorForState } from './world/layout';

const MANUAL_NUDGE_HOLD_MS = 2 * 60 * 1000;

const snapshotSaver = createThrottledSnapshotSaver(10_000);

const FALLBACK_BOOTSTRAP_SNAPSHOT: SimSnapshot = {
  version: 3,
  canonicalTimeMs: Date.now(),
  rngState: 0x5f3759df,
  residentName: 'Elliot',
  resident: {
    state: 'READ',
    currentRoomId: 'living-kitchen',
    targetAnchorId: 'anchor-armchair',
    flavorText: 'Settling into a quiet chapter',
    needs: { energy: 82, hunger: 76, comfort: 88, leisure: 84 },
    activityStartedAtMs: Date.now(),
    nudgeLockUntilMs: 0,
    commitmentUntilMs: Date.now() + 25 * 60_000,
    cooldowns: {},
    lastDecision: null,
  },
  pet: {
    name: 'Sophia',
    state: 'NAP_HEARTH',
    currentRoomId: 'living-kitchen',
    targetAnchorId: 'anchor-armchair',
    targetOffset: [0.85, -0.45],
    flavorText: 'Curled up in a warm loaf',
    needs: { energy: 78, hunger: 74, curiosity: 72, coziness: 86 },
    activityStartedAtMs: Date.now(),
    commitmentUntilMs: Date.now() + 30 * 60_000,
    cooldowns: {},
    lastDecision: null,
    recentEvents: [],
  },
  recentEvents: [],
  tvSession: null,
  readingSession: null,
  bookBookmark: {
    title: 'Witches Abroad',
    author: 'Terry Pratchett',
    currentPage: 42,
    totalPages: 352,
    progressPct: 12,
  },
};

const FOLLOW_CYCLE: readonly FollowTarget[] = ['none', 'resident', 'pet'];

interface SimStoreState {
  snapshot: SimSnapshot;
  hydrated: boolean;
  activeSkinId: string;
  timeMode: TimeMode;
  scrubHour: number;
  ecoMode: boolean;
  followTarget: FollowTarget;
  weatherBySkin: Record<string, WeatherData>;

  hydrate: (params: SimStepParams, nowMs?: number) => void;
  step: (deltaMinutes: number, params: SimStepParams) => void;
  catchUp: (targetTimeMs: number, params: SimStepParams) => void;
  flushPersistence: () => void;
  setSkinId: (skinId: string, params: SimStepParams) => void;
  setTimeMode: (mode: TimeMode) => void;
  setScrubHour: (hour: number) => void;
  toggleEcoMode: () => void;
  cycleFollowTarget: () => void;
  setWeather: (skinId: string, weather: WeatherData) => void;
  nudgeNext: (nowMs: number, params: SimStepParams) => ResidentState;
  nudgeToState: (
    nextState: ResidentState,
    nowMs: number,
    params: SimStepParams,
  ) => void;
}

export const useSimStore = create<SimStoreState>((set, get) => ({
  snapshot: FALLBACK_BOOTSTRAP_SNAPSHOT,
  hydrated: false,
  activeSkinId: 'corfu-villa',
  timeMode: 'LIVE',
  scrubHour: 17.5,
  ecoMode: false,
  followTarget: 'none',
  weatherBySkin: {},

  hydrate: (params, nowMs = Date.now()) => {
    const loaded = loadSimSnapshot(
      (legacyBookmark) =>
        createInitialSnapshot(
          nowMs,
          (nowMs & 0xffffffff) >>> 0,
          params,
          legacyBookmark,
        ),
      params.layout,
    );
    const caughtUp = catchUpSimulation(loaded, nowMs, params);
    snapshotSaver.flush(caughtUp, nowMs);
    set({ snapshot: caughtUp, hydrated: true });
  },

  step: (deltaMinutes, params) => {
    if (deltaMinutes <= 0) return;
    const next = stepSimulation(get().snapshot, deltaMinutes, params);
    snapshotSaver.maybeSave(next);
    set({ snapshot: next });
  },

  catchUp: (targetTimeMs, params) => {
    const next = catchUpSimulation(get().snapshot, targetTimeMs, params);
    snapshotSaver.flush(next, targetTimeMs);
    set({ snapshot: next });
  },

  flushPersistence: () => {
    snapshotSaver.flush(get().snapshot);
  },

  setSkinId: (skinId, params) => {
    const prev = get().snapshot;
    const anchor = findAnchorForState(params.layout, prev.resident.state);
    const rng = new Mulberry32(prev.rngState);

    // Map Sophia cleanly into the new skin's matching indoor room
    const petAnchor =
      params.layout.anchors.find(
        (a) =>
          a.roomId !== 'bedroom-alcove' &&
          !params.layout.rooms.find((r) => r.id === a.roomId)?.isOutdoor &&
          (a.affordances.includes('read') || a.affordances.includes('watch_tv')),
      ) ?? anchor;
    const petRoom = params.layout.rooms.find((r) => r.id === petAnchor.roomId);
    const petOffset = computeSafePetOffset(petAnchor, params.layout, rng);

    const nextSnapshot: SimSnapshot = {
      ...prev,
      rngState: rng.getState(),
      resident: {
        ...prev.resident,
        currentRoomId: anchor.roomId,
        targetAnchorId: anchor.id,
        flavorText: pickRoomAwareFlavor({
          flavorMap: params.flavorMap,
          outdoorFlavorMap: params.outdoorFlavorMap,
          state: prev.resident.state,
          anchor,
          layout: params.layout,
          rng,
        }),
      },
      pet: {
        ...prev.pet,
        currentRoomId: petAnchor.roomId,
        targetAnchorId: petAnchor.id,
        targetOffset: petOffset,
        flavorText: pickPetFlavorLine({
          state: prev.pet.state,
          roomName: petRoom?.name ?? petAnchor.roomId,
          isOutdoor: petRoom?.isOutdoor ?? false,
          residentState: prev.resident.state,
          rng,
        }),
      },
    };
    snapshotSaver.flush(nextSnapshot);
    set({
      activeSkinId: skinId,
      snapshot: nextSnapshot,
    });
  },

  // Strict separation: Time Peek ONLY affects visual lighting preview, never canonical sim state
  setTimeMode: (mode) => set({ timeMode: mode }),

  setScrubHour: (hour) =>
    set({
      scrubHour: Math.max(0, Math.min(24, hour)),
    }),

  toggleEcoMode: () => set((s) => ({ ecoMode: !s.ecoMode })),

  cycleFollowTarget: () =>
    set((s) => {
      const idx = FOLLOW_CYCLE.indexOf(s.followTarget);
      return { followTarget: FOLLOW_CYCLE[(idx + 1) % FOLLOW_CYCLE.length] };
    }),

  setWeather: (skinId, weather) =>
    set((state) => ({
      weatherBySkin: {
        ...state.weatherBySkin,
        [skinId]: weather,
      },
    })),

  nudgeNext: (nowMs, params) => {
    const current = get().snapshot;
    const idx = NUDGE_CYCLE.indexOf(current.resident.state);
    const nextState = NUDGE_CYCLE[(idx + 1) % NUDGE_CYCLE.length];
    const next = applyManualNudge(
      current,
      nextState,
      nowMs,
      MANUAL_NUDGE_HOLD_MS,
      params,
    );
    snapshotSaver.flush(next, nowMs);
    set({ snapshot: next });
    return nextState;
  },

  nudgeToState: (nextState, nowMs, params) => {
    const next = applyManualNudge(
      get().snapshot,
      nextState,
      nowMs,
      MANUAL_NUDGE_HOLD_MS,
      params,
    );
    snapshotSaver.flush(next, nowMs);
    set({ snapshot: next });
  },
}));
