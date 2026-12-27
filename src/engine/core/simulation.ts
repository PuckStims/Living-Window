import { getPosition } from 'suncalc';
import {
  advanceReadingSession,
  advanceTvSession,
  createDefaultBookmark,
  startReadingSession,
  startTvSession,
  type BookBookmark,
} from '../../data/mediaManager';
import {
  evaluateNextActivity,
  getEligibleAnchorsForState,
  pickRoomAwareFlavor,
  type DecisionTrace,
} from '../behavior/brain';
import {
  computeSafePetOffset,
  evaluateNextPetActivity,
  pickPetFlavorLine,
} from '../behavior/petBrain';
import { getLocalHourFloat } from '../environment';
import { DEFAULT_COZY_PROFILE, type ResidentProfile } from '../primitives/profile';
import type {
  GeoCoordinates,
  PetNeeds,
  PetState,
  ReadingSession,
  ResidentState,
  SoftNeeds,
  TvSession,
  WeatherData,
} from '../types';
import { findAnchorForState, type WorldLayout } from '../world/layout';
import { Mulberry32 } from './rng';

export interface PetSnapshot {
  name: 'Sophia';
  state: PetState;
  currentRoomId: string;
  targetAnchorId: string;
  targetOffset: [number, number];
  flavorText: string;
  needs: PetNeeds;
  activityStartedAtMs: number;
  commitmentUntilMs: number;
  cooldowns: Partial<Record<PetState, number>>;
  lastDecision: DecisionTrace<PetState> | null;
  recentEvents: DecisionTrace<PetState>[];
}

export interface SimSnapshot {
  version: 3;
  canonicalTimeMs: number;
  rngState: number;
  residentName: 'Elliot';
  resident: {
    state: ResidentState;
    currentRoomId: string;
    targetAnchorId: string;
    flavorText: string;
    needs: SoftNeeds;
    activityStartedAtMs: number;
    nudgeLockUntilMs: number;
    commitmentUntilMs: number;
    cooldowns: Partial<Record<ResidentState, number>>;
    lastDecision: DecisionTrace<ResidentState> | null;
  };
  pet: PetSnapshot;
  recentEvents: DecisionTrace<ResidentState>[];
  tvSession: TvSession | null;
  readingSession: ReadingSession | null;
  bookBookmark: BookBookmark;
}

export interface SimStepParams {
  geo: GeoCoordinates;
  flavorMap: Record<ResidentState, string[]>;
  outdoorFlavorMap?: Partial<Record<ResidentState, string[]>>;
  layout: WorldLayout;
  weather?: WeatherData;
  profile?: ResidentProfile;
}

export const MAX_CATCHUP_HOURS = 24;
export const CATCHUP_CHUNK_MINUTES = 5;
export const MAX_RECENT_EVENTS = 12;

function clampNeed(value: number): number {
  return Math.max(8, Math.min(100, value));
}

function advanceNeeds(
  needs: SoftNeeds,
  residentState: ResidentState,
  deltaMinutes: number,
): SoftNeeds {
  return {
    energy: clampNeed(
      needs.energy +
        (residentState === 'SLEEP'
          ? 0.95
          : residentState === 'STRETCH'
            ? 0.12
            : -0.04) *
          deltaMinutes,
    ),
    hunger: clampNeed(
      needs.hunger +
        (residentState === 'EAT'
          ? 2.4
          : residentState === 'BREW_DRINK'
            ? 0.35
            : -0.06) *
          deltaMinutes,
    ),
    comfort: clampNeed(
      needs.comfort +
        (residentState === 'SLEEP' ||
        residentState === 'BREW_DRINK' ||
        residentState === 'READ' ||
        residentState === 'WATCH_TV'
          ? 0.45
          : -0.03) *
          deltaMinutes,
    ),
    leisure: clampNeed(
      needs.leisure +
        (residentState === 'READ' ||
        residentState === 'WATCH_TV' ||
        residentState === 'WINDOW_GAZE'
          ? 0.65
          : -0.05) *
          deltaMinutes,
    ),
  };
}

function advancePetNeeds(
  needs: PetNeeds,
  petState: PetState,
  deltaMinutes: number,
): PetNeeds {
  const isNapping = petState === 'NAP_HEARTH' || petState === 'NAP_SUNBEAM';
  return {
    energy: clampNeed(
      needs.energy + (isNapping ? 1.15 : -0.14) * deltaMinutes,
    ),
    hunger: clampNeed(
      needs.hunger +
        (petState === 'KITCHEN_SUPERVISE' ? 0.65 : -0.09) * deltaMinutes,
    ),
    curiosity: clampNeed(
      needs.curiosity +
        (petState === 'WINDOW_WATCH' || petState === 'FOLLOW_RESIDENT'
          ? 0.85
          : -0.06) *
          deltaMinutes,
    ),
    coziness: clampNeed(
      needs.coziness +
        (isNapping || petState === 'GROOM_STRETCH' || petState === 'FOLLOW_RESIDENT'
          ? 0.65
          : -0.04) *
          deltaMinutes,
    ),
  };
}

function pickInitialStateForHour(hour: number): ResidentState {
  const h = ((hour % 24) + 24) % 24;
  if (h < 7 || h >= 23) return 'SLEEP';
  if (h < 8.2) return 'BREW_DRINK';
  if (h < 9.0) return 'EAT';
  if (h < 12.2) return 'READ';
  if (h < 13.5) return 'EAT';
  if (h < 16.5) return 'READ';
  if (h < 18.0) return 'WINDOW_GAZE';
  if (h < 19.2) return 'EAT';
  if (h < 22.0) return 'WATCH_TV';
  return 'READ';
}

export function createInitialPetSnapshot(
  nowMs: number,
  layout: WorldLayout,
  residentState: ResidentState,
  rng: Mulberry32,
): PetSnapshot {
  const indoorRoom =
    layout.rooms.find((r) => !r.isOutdoor && r.id !== 'bedroom-alcove') ??
    layout.rooms.find((r) => !r.isOutdoor) ??
    layout.rooms[0];

  const anchor =
    layout.anchors.find(
      (a) =>
        a.roomId === indoorRoom.id &&
        (a.affordances.includes('read') || a.affordances.includes('watch_tv')),
    ) ??
    layout.anchors.find((a) => a.roomId === indoorRoom.id) ??
    layout.anchors[0];

  const initialState: PetState =
    residentState === 'COOK' || residentState === 'EAT'
      ? 'KITCHEN_SUPERVISE'
      : 'NAP_HEARTH';
  const offset = computeSafePetOffset(anchor, layout, rng);

  return {
    name: 'Sophia',
    state: initialState,
    currentRoomId: anchor.roomId,
    targetAnchorId: anchor.id,
    targetOffset: offset,
    flavorText: pickPetFlavorLine({
      state: initialState,
      roomName: indoorRoom.name,
      isOutdoor: indoorRoom.isOutdoor,
      residentState,
      rng,
    }),
    needs: {
      energy: 78,
      hunger: 74,
      curiosity: 72,
      coziness: 86,
    },
    activityStartedAtMs: nowMs,
    commitmentUntilMs: nowMs + rng.int(25, 45) * 60_000,
    cooldowns: {},
    lastDecision: null,
    recentEvents: [],
  };
}

export function createInitialSnapshot(
  nowMs: number,
  seed: number,
  params: SimStepParams,
  initialBookmark?: BookBookmark,
): SimSnapshot {
  const rng = new Mulberry32(seed);
  const profile = params.profile ?? DEFAULT_COZY_PROFILE;
  const localHour = getLocalHourFloat(new Date(nowMs), params.geo.timezone);
  const initialState = pickInitialStateForHour(localHour);
  const eligible = getEligibleAnchorsForState(
    params.layout,
    initialState,
    false,
  );
  const anchor =
    eligible.length > 0
      ? rng.pick(eligible)
      : findAnchorForState(params.layout, initialState);
  const bookBookmark = initialBookmark ?? createDefaultBookmark(rng);
  const dwell = profile.dwellMinutes[initialState];
  const commitmentUntilMs = nowMs + rng.int(dwell.min, dwell.max) * 60_000;
  const pet = createInitialPetSnapshot(nowMs, params.layout, initialState, rng);

  return {
    version: 3,
    canonicalTimeMs: nowMs,
    rngState: rng.getState(),
    residentName: 'Elliot',
    resident: {
      state: initialState,
      currentRoomId: anchor.roomId,
      targetAnchorId: anchor.id,
      flavorText: pickRoomAwareFlavor({
        flavorMap: params.flavorMap,
        outdoorFlavorMap: params.outdoorFlavorMap,
        state: initialState,
        anchor,
        layout: params.layout,
        rng,
      }),
      needs: {
        energy: initialState === 'SLEEP' ? 68 : 82,
        hunger: 76,
        comfort: 88,
        leisure: 84,
      },
      activityStartedAtMs: nowMs,
      nudgeLockUntilMs: 0,
      commitmentUntilMs,
      cooldowns: {},
      lastDecision: null,
    },
    pet,
    recentEvents: [],
    tvSession:
      initialState === 'WATCH_TV' ? startTvSession(rng) : null,
    readingSession:
      initialState === 'READ' ? startReadingSession(bookBookmark, rng) : null,
    bookBookmark,
  };
}

/**
 * Pure deterministic multi-agent simulation step for both Elliot and Sophia.
 * Zero React, Zustand, or DOM/storage side effects.
 */
export function stepSimulation(
  snapshot: SimSnapshot,
  deltaMinutes: number,
  params: SimStepParams,
): SimSnapshot {
  const safeDelta = Math.max(0, deltaMinutes);
  const nextTimeMs = snapshot.canonicalTimeMs + safeDelta * 60_000;
  const rng = new Mulberry32(snapshot.rngState);
  const profile = params.profile ?? DEFAULT_COZY_PROFILE;

  let nextState = snapshot.resident.state;
  let nextAnchorId = snapshot.resident.targetAnchorId;
  let nextRoomId = snapshot.resident.currentRoomId;
  let nextFlavor = snapshot.resident.flavorText;
  let activityStartedAtMs = snapshot.resident.activityStartedAtMs;
  let nudgeLockUntilMs = snapshot.resident.nudgeLockUntilMs;
  let commitmentUntilMs = snapshot.resident.commitmentUntilMs;
  let cooldowns = snapshot.resident.cooldowns;
  let lastDecision = snapshot.resident.lastDecision;
  let recentEvents = snapshot.recentEvents;

  const nextNeeds = advanceNeeds(snapshot.resident.needs, nextState, safeDelta);

  let nextTv = snapshot.tvSession;
  let tvEpisodeJustEnded = false;
  if (nextState === 'WATCH_TV' && nextTv) {
    const tvAdvance = advanceTvSession(nextTv, safeDelta, rng);
    nextTv = tvAdvance.tvSession;
    tvEpisodeJustEnded = tvAdvance.episodeEnded;
  }

  let nextReading = snapshot.readingSession;
  let nextBookmark = snapshot.bookBookmark;
  if (nextState === 'READ' && nextReading) {
    const res = advanceReadingSession(nextReading, nextBookmark, safeDelta, rng);
    nextReading = res.readingSession;
    nextBookmark = res.bookBookmark;
  }

  const stepDate = new Date(nextTimeMs);
  const localHour = getLocalHourFloat(stepDate, params.geo.timezone);
  const sunAltitudeDeg = getPosition(
    stepDate,
    params.geo.lat,
    params.geo.lon,
  ).altitude;

  if (nextTimeMs >= nudgeLockUntilMs) {
    nudgeLockUntilMs = 0;
    const decision = evaluateNextActivity({
      currentState: nextState,
      currentRoomId: nextRoomId,
      currentAnchorId: nextAnchorId,
      localHour,
      sunAltitudeDeg,
      nowMs: nextTimeMs,
      needs: nextNeeds,
      layout: params.layout,
      weather: params.weather,
      readingSession: nextReading,
      tvEpisodeJustEnded,
      commitmentUntilMs,
      cooldowns,
      rng,
      profile,
    });

    commitmentUntilMs = decision.nextCommitmentUntilMs;
    cooldowns = decision.nextCooldowns;

    if (decision.shouldTransition && decision.trace) {
      nextState = decision.nextState;
      nextAnchorId = decision.nextAnchor.id;
      nextRoomId = decision.nextAnchor.roomId;
      nextFlavor = pickRoomAwareFlavor({
        flavorMap: params.flavorMap,
        outdoorFlavorMap: params.outdoorFlavorMap,
        state: nextState,
        anchor: decision.nextAnchor,
        layout: params.layout,
        rng,
      });
      activityStartedAtMs = nextTimeMs;
      lastDecision = decision.trace;
      recentEvents = [decision.trace, ...recentEvents].slice(
        0,
        MAX_RECENT_EVENTS,
      );

      nextTv =
        nextState === 'WATCH_TV'
          ? startTvSession(rng, snapshot.tvSession?.title)
          : null;
      nextReading =
        nextState === 'READ'
          ? startReadingSession(nextBookmark, rng)
          : null;
    } else if (nextAnchorId !== decision.nextAnchor.id) {
      nextAnchorId = decision.nextAnchor.id;
      nextRoomId = decision.nextAnchor.roomId;
    }
  }

  // Step Sophia (autonomous pet companion) on the same primitives & RNG
  const residentRoomChanged = nextRoomId !== snapshot.resident.currentRoomId;
  const nextPetNeeds = advancePetNeeds(
    snapshot.pet.needs,
    snapshot.pet.state,
    safeDelta,
  );

  const petDecision = evaluateNextPetActivity({
    currentState: snapshot.pet.state,
    currentRoomId: snapshot.pet.currentRoomId,
    currentAnchorId: snapshot.pet.targetAnchorId,
    currentOffset: snapshot.pet.targetOffset,
    localHour,
    sunAltitudeDeg,
    nowMs: nextTimeMs,
    needs: nextPetNeeds,
    layout: params.layout,
    weather: params.weather,
    residentState: nextState,
    residentRoomId: nextRoomId,
    residentAnchorId: nextAnchorId,
    residentRoomChanged,
    commitmentUntilMs: snapshot.pet.commitmentUntilMs,
    cooldowns: snapshot.pet.cooldowns,
    rng,
  });

  let nextPet: PetSnapshot = {
    ...snapshot.pet,
    needs: nextPetNeeds,
    commitmentUntilMs: petDecision.nextCommitmentUntilMs,
    cooldowns: petDecision.nextCooldowns,
  };

  if (petDecision.shouldTransition && petDecision.trace) {
    const destRoom = params.layout.rooms.find(
      (r) => r.id === petDecision.nextAnchor.roomId,
    );
    nextPet = {
      ...nextPet,
      state: petDecision.nextState,
      currentRoomId: petDecision.nextAnchor.roomId,
      targetAnchorId: petDecision.nextAnchor.id,
      targetOffset: petDecision.nextOffset,
      flavorText: pickPetFlavorLine({
        state: petDecision.nextState,
        roomName: destRoom?.name ?? petDecision.nextAnchor.roomId,
        isOutdoor: destRoom?.isOutdoor ?? false,
        residentState: nextState,
        rng,
      }),
      activityStartedAtMs: nextTimeMs,
      lastDecision: petDecision.trace,
      recentEvents: [petDecision.trace, ...snapshot.pet.recentEvents].slice(
        0,
        MAX_RECENT_EVENTS,
      ),
    };
  }

  return {
    version: 3,
    canonicalTimeMs: nextTimeMs,
    rngState: rng.getState(),
    residentName: 'Elliot',
    resident: {
      state: nextState,
      currentRoomId: nextRoomId,
      targetAnchorId: nextAnchorId,
      flavorText: nextFlavor,
      needs: nextNeeds,
      activityStartedAtMs,
      nudgeLockUntilMs,
      commitmentUntilMs,
      cooldowns,
      lastDecision,
    },
    pet: nextPet,
    recentEvents,
    tvSession: nextTv,
    readingSession: nextReading,
    bookBookmark: nextBookmark,
  };
}

/**
 * Catches a persisted or backgrounded snapshot up to `targetTimeMs` in discrete
 * 5-minute steps (capped at 24 hours max) so both Elliot and Sophia stay synchronized.
 */
export function catchUpSimulation(
  snapshot: SimSnapshot,
  targetTimeMs: number,
  params: SimStepParams,
): SimSnapshot {
  if (targetTimeMs <= snapshot.canonicalTimeMs) {
    return snapshot;
  }

  const maxCatchupMs = MAX_CATCHUP_HOURS * 60 * 60 * 1000;
  let current = snapshot;

  if (targetTimeMs - current.canonicalTimeMs > maxCatchupMs) {
    current = {
      ...current,
      canonicalTimeMs: targetTimeMs - maxCatchupMs,
    };
  }

  let remainingMinutes = (targetTimeMs - current.canonicalTimeMs) / 60_000;
  while (remainingMinutes > 0.0001) {
    const chunk = Math.min(CATCHUP_CHUNK_MINUTES, remainingMinutes);
    current = stepSimulation(current, chunk, params);
    remainingMinutes -= chunk;
  }

  if (current.canonicalTimeMs !== targetTimeMs) {
    current = {
      ...current,
      canonicalTimeMs: targetTimeMs,
    };
  }

  return current;
}

export function applyManualNudge(
  snapshot: SimSnapshot,
  nextState: ResidentState,
  nowMs: number,
  durationMs: number,
  params: SimStepParams,
): SimSnapshot {
  const rng = new Mulberry32(snapshot.rngState);
  const eligible = getEligibleAnchorsForState(params.layout, nextState, false);
  const anchor =
    eligible.length > 0
      ? rng.pick(eligible)
      : findAnchorForState(params.layout, nextState);

  const nextTv =
    nextState === 'WATCH_TV'
      ? snapshot.resident.state === 'WATCH_TV' && snapshot.tvSession
        ? snapshot.tvSession
        : startTvSession(rng, snapshot.tvSession?.title)
      : null;

  const nextReading =
    nextState === 'READ'
      ? snapshot.resident.state === 'READ' && snapshot.readingSession
        ? snapshot.readingSession
        : startReadingSession(snapshot.bookBookmark, rng)
      : null;

  const trace: DecisionTrace<ResidentState> = {
    timestampMs: nowMs,
    fromState: snapshot.resident.state,
    toState: nextState,
    reason: 'Manual nudge by viewer',
    topCandidates: [{ state: nextState, score: 1 }],
    firedRules: ['manual-nudge'],
  };

  return {
    ...snapshot,
    rngState: rng.getState(),
    resident: {
      ...snapshot.resident,
      state: nextState,
      currentRoomId: anchor.roomId,
      targetAnchorId: anchor.id,
      flavorText: pickRoomAwareFlavor({
        flavorMap: params.flavorMap,
        outdoorFlavorMap: params.outdoorFlavorMap,
        state: nextState,
        anchor,
        layout: params.layout,
        rng,
      }),
      activityStartedAtMs: nowMs,
      nudgeLockUntilMs: nowMs + durationMs,
      commitmentUntilMs: nowMs + durationMs,
      lastDecision: trace,
    },
    recentEvents: [trace, ...snapshot.recentEvents].slice(0, MAX_RECENT_EVENTS),
    tvSession: nextTv,
    readingSession: nextReading,
  };
}
