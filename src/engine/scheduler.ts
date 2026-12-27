import type { RngSource } from './core/rng';
import type {
  PetState,
  ReadingSession,
  ResidentState,
  SlotName,
  TvSession,
} from './types';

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

export const NUDGE_CYCLE: readonly ResidentState[] = [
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
  rng?: RngSource,
  outdoorFlavorMap?: Partial<Record<ResidentState, string[]>>,
  isOutdoor = false,
): string {
  const outdoorPool = isOutdoor ? outdoorFlavorMap?.[state] : undefined;
  const lines =
    outdoorPool && outdoorPool.length > 0 ? outdoorPool : flavorMap[state];
  if (!lines || lines.length === 0) return state.toLowerCase();
  if (rng) return rng.pick(lines);
  return lines[0];
}

export function formatResidentStatus(params: {
  residentName?: string;
  residentState: ResidentState;
  flavorText: string;
  tvSession: TvSession | null;
  readingSession: ReadingSession | null;
}): {
  headline: string;
  subline: string;
} {
  const {
    residentName = 'Elliot',
    residentState,
    tvSession,
    readingSession,
    flavorText,
  } = params;

  if (residentState === 'READ' && readingSession) {
    const pct = Math.round(readingSession.progressPct);
    return {
      headline: `${residentName} · Reading ${readingSession.title} · p. ${readingSession.currentPage}/${readingSession.totalPages} (${pct}%)`,
      subline: `${readingSession.author} · ${flavorText}`,
    };
  }

  if (residentState === 'WATCH_TV' && tvSession) {
    const minsLeft = Math.max(1, Math.ceil(tvSession.minutesRemaining));
    return {
      headline: `${residentName} · Watching ${tvSession.title} · ${minsLeft}m left`,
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
    headline: `${residentName} · ${flavorText || fallbackVerb[residentState]}`,
    subline:
      residentState === 'SLEEP'
        ? 'Resting through the quiet hours'
        : residentState === 'COOK'
          ? 'Warm aromas drifting through the room'
          : residentState === 'BREW_DRINK'
            ? 'Steam curling from a ceramic mug'
            : residentState === 'EAT'
              ? 'Taking an unhurried meal at the table'
              : residentState === 'STRETCH'
                ? 'Loosening shoulders & breathing deep'
                : 'Taking in the view outside',
  };
}

export function formatPetStatus(params: {
  petName?: string;
  petState: PetState;
  flavorText: string;
  roomName?: string;
}): string {
  const { petName = 'Sophia', petState, flavorText, roomName } = params;
  if (flavorText) {
    return roomName ? `${petName} · ${flavorText} (${roomName})` : `${petName} · ${flavorText}`;
  }
  const fallback: Record<PetState, string> = {
    NAP_HEARTH: 'Curled up by the warm hearth',
    NAP_SUNBEAM: 'Basking in a quiet sunbeam',
    KITCHEN_SUPERVISE: 'Supervising kitchen prep',
    FOLLOW_RESIDENT: 'Keeping Elliot company',
    WINDOW_WATCH: 'Watching birds outside',
    GROOM_STRETCH: 'Stretching & grooming paws',
  };
  return roomName
    ? `${petName} · ${fallback[petState]} (${roomName})`
    : `${petName} · ${fallback[petState]}`;
}
