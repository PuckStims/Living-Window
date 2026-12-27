import { getLocalHourFloat } from './environment';
import { useSimStore } from './simStore';
import type { GeoCoordinates, ResidentState, SlotName } from './types';

interface ScheduleBlock {
  startHour: number;
  endHour: number;
  state: ResidentState;
  slot: SlotName;
}

const DAILY_ROUTINE: ScheduleBlock[] = [
  { startHour: 0, endHour: 7.0, state: 'SLEEP', slot: 'bed' },
  { startHour: 7.0, endHour: 7.25, state: 'STRETCH', slot: 'window' },
  { startHour: 7.25, endHour: 7.55, state: 'BREW_DRINK', slot: 'counter' },
  { startHour: 7.55, endHour: 8.35, state: 'COOK', slot: 'stove' },
  { startHour: 8.35, endHour: 9.15, state: 'EAT', slot: 'table' },
  { startHour: 9.15, endHour: 10.75, state: 'READ', slot: 'armchair' },
  { startHour: 10.75, endHour: 11.35, state: 'WINDOW_GAZE', slot: 'window' },
  { startHour: 11.35, endHour: 12.15, state: 'BREW_DRINK', slot: 'counter' },
  { startHour: 12.15, endHour: 12.9, state: 'COOK', slot: 'stove' },
  { startHour: 12.9, endHour: 13.5, state: 'EAT', slot: 'table' },
  { startHour: 13.5, endHour: 15.5, state: 'READ', slot: 'armchair' },
  { startHour: 15.5, endHour: 15.9, state: 'STRETCH', slot: 'window' },
  { startHour: 15.9, endHour: 16.45, state: 'BREW_DRINK', slot: 'counter' },
  { startHour: 16.45, endHour: 17.75, state: 'WINDOW_GAZE', slot: 'window' },
  { startHour: 17.75, endHour: 18.5, state: 'COOK', slot: 'stove' },
  { startHour: 18.5, endHour: 19.25, state: 'EAT', slot: 'table' },
  { startHour: 19.25, endHour: 22.0, state: 'WATCH_TV', slot: 'couch' },
  { startHour: 22.0, endHour: 23.0, state: 'READ', slot: 'armchair' },
  { startHour: 23.0, endHour: 24.0, state: 'SLEEP', slot: 'bed' },
];

export const STATE_SLOT_MAP: Record<ResidentState, SlotName> = {
  SLEEP: 'bed',
  BREW_DRINK: 'counter',
  COOK: 'stove',
  EAT: 'table',
  READ: 'armchair',
  WATCH_TV: 'couch',
  STRETCH: 'window',
  WINDOW_GAZE: 'window',
};

const NUDGE_CYCLE: ResidentState[] = [
  'READ',
  'WATCH_TV',
  'COOK',
  'BREW_DRINK',
  'WINDOW_GAZE',
  'EAT',
  'STRETCH',
  'SLEEP',
];

export function pickFlavorLine(
  flavorMap: Record<ResidentState, string[]>,
  state: ResidentState,
): string {
  const lines = flavorMap[state];
  if (!lines || lines.length === 0) return state.toLowerCase();
  return lines[Math.floor(Math.random() * lines.length)];
}

export function getScheduledActivity(localHourFloat: number): {
  state: ResidentState;
  slot: SlotName;
} {
  const h = ((localHourFloat % 24) + 24) % 24;
  for (const block of DAILY_ROUTINE) {
    if (h >= block.startHour && h < block.endHour) {
      return { state: block.state, slot: block.slot };
    }
  }
  return { state: 'SLEEP', slot: 'bed' };
}

export function syncRoutineToSkin(
  geo: GeoCoordinates,
  flavorMap: Record<ResidentState, string[]>,
  now: Date = new Date(),
): void {
  const store = useSimStore.getState();

  // Respect an active manual nudge until it expires
  if (store.nudgeLockUntilMs > Date.now()) {
    return;
  }

  const localHour =
    store.timeMode === 'LIVE'
      ? getLocalHourFloat(now, geo.timezone)
      : store.scrubHour;

  const target = getScheduledActivity(localHour);
  if (store.residentState !== target.state || store.targetSlot !== target.slot) {
    store.transitionActivity(
      target.state,
      target.slot,
      pickFlavorLine(flavorMap, target.state),
    );
  }
}

export function nudgeNextActivity(
  flavorMap: Record<ResidentState, string[]>,
): ResidentState {
  const store = useSimStore.getState();
  const currentIdx = NUDGE_CYCLE.indexOf(store.residentState);
  const nextState = NUDGE_CYCLE[(currentIdx + 1) % NUDGE_CYCLE.length];
  const nextSlot = STATE_SLOT_MAP[nextState];
  // Hold the nudged activity for 2 real minutes before autonomous routine resumes
  store.transitionActivity(
    nextState,
    nextSlot,
    pickFlavorLine(flavorMap, nextState),
    2 * 60 * 1000,
  );
  return nextState;
}

export function formatResidentStatus(): {
  headline: string;
  subline: string;
} {
  const { residentState, tvSession, readingSession, flavorText } =
    useSimStore.getState();

  if (residentState === 'READ' && readingSession) {
    const pct = Math.round(readingSession.progressPct);
    return {
      headline: `Reading ${readingSession.title} · ${pct}%`,
      subline: `${readingSession.author} · ${flavorText}`,
    };
  }

  if (residentState === 'WATCH_TV' && tvSession) {
    const minsLeft = Math.max(1, Math.ceil(tvSession.minutesRemaining));
    return {
      headline: `Watching ${tvSession.title} · ${minsLeft}m left`,
      subline: flavorText,
    };
  }

  const fallbackVerb: Record<ResidentState, string> = {
    SLEEP: 'Sleeping',
    BREW_DRINK: 'Brewing a warm drink',
    COOK: 'Cooking',
    EAT: 'Having a meal',
    READ: 'Reading',
    WATCH_TV: 'Watching TV',
    STRETCH: 'Stretching',
    WINDOW_GAZE: 'Looking out the window',
  };

  return {
    headline: flavorText || fallbackVerb[residentState],
    subline:
      residentState === 'SLEEP'
        ? 'Resting through the quiet hours'
        : residentState === 'COOK'
          ? 'Warm aromas drifting through the room'
          : residentState === 'BREW_DRINK'
            ? 'Steam curling from a ceramic mug'
            : residentState === 'EAT'
              ? 'Taking a unhurried meal at the table'
              : residentState === 'STRETCH'
                ? 'Loosening shoulders & breathing deep'
                : 'Taking in the view outside',
  };
}
