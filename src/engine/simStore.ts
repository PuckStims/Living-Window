import { create } from 'zustand';
import {
  advanceReadingSession,
  advanceTvSession,
  startReadingSession,
  startTvSession,
} from '../data/mediaManager';
import type {
  ReadingSession,
  ResidentState,
  SlotName,
  SoftNeeds,
  TimeMode,
  TvSession,
  WeatherData,
} from './types';

interface SimStoreState {
  activeSkinId: string;
  timeMode: TimeMode;
  scrubHour: number;
  residentState: ResidentState;
  targetSlot: SlotName;
  flavorText: string;
  needs: SoftNeeds;
  tvSession: TvSession | null;
  readingSession: ReadingSession | null;
  nudgeLockUntilMs: number;
  weatherBySkin: Record<string, WeatherData>;

  setSkinId: (skinId: string) => void;
  setTimeMode: (mode: TimeMode) => void;
  setScrubHour: (hour: number) => void;
  setWeather: (skinId: string, weather: WeatherData) => void;
  transitionActivity: (
    nextState: ResidentState,
    slot: SlotName,
    flavorText: string,
    nudgeDurationMs?: number,
  ) => void;
  updateFlavorText: (flavorText: string) => void;
  tickSimulation: (elapsedRealMinutes: number) => void;
  clearNudgeLock: () => void;
}

function clampNeed(value: number): number {
  return Math.max(8, Math.min(100, value));
}

export const useSimStore = create<SimStoreState>((set, get) => ({
  activeSkinId: 'corfu-villa',
  timeMode: 'LIVE',
  scrubHour: 17.5,
  residentState: 'READ',
  targetSlot: 'armchair',
  flavorText: 'Settling into a quiet chapter',
  needs: {
    energy: 82,
    hunger: 76,
    comfort: 88,
    leisure: 84,
  },
  tvSession: null,
  readingSession: startReadingSession(),
  nudgeLockUntilMs: 0,
  weatherBySkin: {},

  setSkinId: (skinId) =>
    set({
      activeSkinId: skinId,
      nudgeLockUntilMs: 0,
    }),

  setTimeMode: (mode) =>
    set((state) => ({
      timeMode: mode,
      nudgeLockUntilMs: mode === 'SCRUB' ? 0 : state.nudgeLockUntilMs,
    })),

  setScrubHour: (hour) =>
    set({
      scrubHour: Math.max(0, Math.min(24, hour)),
      nudgeLockUntilMs: 0,
    }),

  setWeather: (skinId, weather) =>
    set((state) => ({
      weatherBySkin: {
        ...state.weatherBySkin,
        [skinId]: weather,
      },
    })),

  transitionActivity: (nextState, slot, flavorText, nudgeDurationMs) => {
    const prev = get();
    let nextTv = prev.tvSession;
    let nextReading = prev.readingSession;

    if (nextState === 'WATCH_TV') {
      nextTv = prev.residentState === 'WATCH_TV' && prev.tvSession
        ? prev.tvSession
        : startTvSession(prev.tvSession?.title);
    } else if (prev.residentState === 'WATCH_TV') {
      nextTv = null;
    }

    if (nextState === 'READ') {
      nextReading = prev.residentState === 'READ' && prev.readingSession
        ? prev.readingSession
        : startReadingSession();
    } else if (prev.residentState === 'READ') {
      nextReading = null;
    }

    set({
      residentState: nextState,
      targetSlot: slot,
      flavorText,
      tvSession: nextTv,
      readingSession: nextReading,
      nudgeLockUntilMs:
        typeof nudgeDurationMs === 'number' && nudgeDurationMs > 0
          ? Date.now() + nudgeDurationMs
          : prev.nudgeLockUntilMs,
    });
  },

  updateFlavorText: (flavorText) => set({ flavorText }),

  clearNudgeLock: () => set({ nudgeLockUntilMs: 0 }),

  tickSimulation: (elapsedRealMinutes) => {
    if (elapsedRealMinutes <= 0) return;
    const state = get();
    const { residentState, needs, tvSession, readingSession } = state;

    // Gentle real-time soft needs dynamics
    const nextNeeds: SoftNeeds = {
      energy: clampNeed(
        needs.energy +
          (residentState === 'SLEEP'
            ? 0.95
            : residentState === 'STRETCH'
              ? 0.12
              : -0.04) *
            elapsedRealMinutes,
      ),
      hunger: clampNeed(
        needs.hunger +
          (residentState === 'EAT'
            ? 2.4
            : residentState === 'BREW_DRINK'
              ? 0.35
              : -0.06) *
            elapsedRealMinutes,
      ),
      comfort: clampNeed(
        needs.comfort +
          (residentState === 'SLEEP' ||
          residentState === 'BREW_DRINK' ||
          residentState === 'READ' ||
          residentState === 'WATCH_TV'
            ? 0.45
            : -0.03) *
            elapsedRealMinutes,
      ),
      leisure: clampNeed(
        needs.leisure +
          (residentState === 'READ' ||
          residentState === 'WATCH_TV' ||
          residentState === 'WINDOW_GAZE'
            ? 0.65
            : -0.05) *
            elapsedRealMinutes,
      ),
    };

    const nextTv =
      residentState === 'WATCH_TV' && tvSession
        ? advanceTvSession(tvSession, elapsedRealMinutes)
        : tvSession;

    const nextReading =
      residentState === 'READ' && readingSession
        ? advanceReadingSession(readingSession, elapsedRealMinutes)
        : readingSession;

    set({
      needs: nextNeeds,
      tvSession: nextTv,
      readingSession: nextReading,
    });
  },
}));
