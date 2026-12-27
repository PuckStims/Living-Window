import {
  findBookMeta,
  isKnownBookTitle,
  pageFromPct,
  type BookBookmark,
} from '../data/mediaManager';
import type { DecisionTrace } from './behavior/brain';
import { Mulberry32 } from './core/rng';
import {
  createInitialPetSnapshot,
  type PetSnapshot,
  type SimSnapshot,
} from './core/simulation';
import type {
  PetState,
  ReadingSession,
  ResidentState,
  SoftNeeds,
  TvSession,
} from './types';
import type { WorldLayout } from './world/layout';

export const SIM_SNAPSHOT_STORAGE_KEY = 'windowpane.simSnapshot.v1';
const LEGACY_BOOKMARK_STORAGE_KEY = 'windowpane.readingBookmark.v1';

const VALID_STATES: ReadonlySet<ResidentState> = new Set([
  'SLEEP',
  'BREW_DRINK',
  'COOK',
  'EAT',
  'READ',
  'WATCH_TV',
  'STRETCH',
  'WINDOW_GAZE',
]);

const VALID_PET_STATES: ReadonlySet<PetState> = new Set([
  'NAP_HEARTH',
  'NAP_SUNBEAM',
  'KITCHEN_SUPERVISE',
  'FOLLOW_RESIDENT',
  'WINDOW_WATCH',
  'GROOM_STRETCH',
]);

interface LegacyBookmarkV1 {
  title: string;
  author: string;
  progressPct: number;
}

export interface LegacySnapshotV1 {
  version: 1;
  canonicalTimeMs: number;
  rngState: number;
  resident: {
    state: ResidentState;
    currentRoomId: string;
    targetAnchorId: string;
    flavorText: string;
    needs: SoftNeeds;
    activityStartedAtMs: number;
    nudgeLockUntilMs: number;
  };
  tvSession: TvSession | null;
  readingSession: {
    title: string;
    author: string;
    progressPct: number;
    sessionTargetMinutes: number;
    sessionElapsedMinutes: number;
  } | null;
  bookBookmark: LegacyBookmarkV1;
}

export interface LegacySnapshotV2 {
  version: 2;
  canonicalTimeMs: number;
  rngState: number;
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
  recentEvents: DecisionTrace<ResidentState>[];
  tvSession: TvSession | null;
  readingSession: ReadingSession | null;
  bookBookmark: BookBookmark;
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function hasValidBaseFields(raw: unknown): raw is LegacySnapshotV1 {
  if (!raw || typeof raw !== 'object') return false;
  const s = raw as Partial<LegacySnapshotV1>;
  if (!isFiniteNumber(s.canonicalTimeMs) || !isFiniteNumber(s.rngState)) {
    return false;
  }

  const r = s.resident;
  if (!r || typeof r !== 'object') return false;
  if (
    !VALID_STATES.has(r.state) ||
    typeof r.currentRoomId !== 'string' ||
    typeof r.targetAnchorId !== 'string' ||
    typeof r.flavorText !== 'string' ||
    !isFiniteNumber(r.activityStartedAtMs) ||
    !isFiniteNumber(r.nudgeLockUntilMs)
  ) {
    return false;
  }

  const n = r.needs;
  if (
    !n ||
    typeof n !== 'object' ||
    !isFiniteNumber(n.energy) ||
    !isFiniteNumber(n.hunger) ||
    !isFiniteNumber(n.comfort) ||
    !isFiniteNumber(n.leisure)
  ) {
    return false;
  }

  const b = s.bookBookmark;
  if (
    !b ||
    typeof b !== 'object' ||
    typeof b.title !== 'string' ||
    typeof b.author !== 'string' ||
    !isFiniteNumber(b.progressPct)
  ) {
    return false;
  }

  return true;
}

function isValidV2(raw: unknown): raw is LegacySnapshotV2 {
  if (!hasValidBaseFields(raw)) return false;
  const s = raw as unknown as Partial<LegacySnapshotV2>;
  if (s.version !== 2) return false;
  if (!s.resident || !isFiniteNumber(s.resident.commitmentUntilMs)) return false;
  if (!Array.isArray(s.recentEvents)) return false;
  const b = s.bookBookmark;
  if (!b || !isFiniteNumber(b.currentPage) || !isFiniteNumber(b.totalPages)) {
    return false;
  }
  return true;
}

function isValidPetSnapshot(raw: unknown): raw is PetSnapshot {
  if (!raw || typeof raw !== 'object') return false;
  const p = raw as Partial<PetSnapshot>;
  if (
    p.name !== 'Sophia' ||
    !p.state ||
    !VALID_PET_STATES.has(p.state) ||
    typeof p.currentRoomId !== 'string' ||
    typeof p.targetAnchorId !== 'string' ||
    !Array.isArray(p.targetOffset) ||
    p.targetOffset.length !== 2 ||
    !isFiniteNumber(p.targetOffset[0]) ||
    !isFiniteNumber(p.targetOffset[1]) ||
    typeof p.flavorText !== 'string' ||
    !isFiniteNumber(p.activityStartedAtMs) ||
    !isFiniteNumber(p.commitmentUntilMs) ||
    !Array.isArray(p.recentEvents)
  ) {
    return false;
  }
  const n = p.needs;
  if (
    !n ||
    !isFiniteNumber(n.energy) ||
    !isFiniteNumber(n.hunger) ||
    !isFiniteNumber(n.curiosity) ||
    !isFiniteNumber(n.coziness)
  ) {
    return false;
  }
  return true;
}

export function isValidSimSnapshot(raw: unknown): raw is SimSnapshot {
  if (!hasValidBaseFields(raw)) return false;
  const s = raw as unknown as Partial<SimSnapshot>;
  if (s.version !== 3) return false;
  if (s.residentName !== 'Elliot') return false;
  if (!s.resident || !isFiniteNumber(s.resident.commitmentUntilMs)) return false;
  if (!Array.isArray(s.recentEvents)) return false;
  if (!isValidPetSnapshot(s.pet)) return false;
  const b = s.bookBookmark;
  if (!b || !isFiniteNumber(b.currentPage) || !isFiniteNumber(b.totalPages)) {
    return false;
  }
  return true;
}

const DEFAULT_FALLBACK_LAYOUT: WorldLayout = {
  rooms: [
    {
      id: 'living-kitchen',
      name: 'Living & Kitchen',
      isOutdoor: false,
      bounds: { min: [-2.0, -3.5], max: [2.2, 3.2] },
    },
  ],
  anchors: [
    {
      id: 'anchor-armchair',
      roomId: 'living-kitchen',
      slot: 'armchair',
      position: [1.35, 0, 2.05],
      rotationY: -Math.PI * 0.65,
      affordances: ['read'],
    },
  ],
  waypoints: [],
};

export function migrateSnapshotV1ToV3(
  v1: LegacySnapshotV1,
  layout: WorldLayout = DEFAULT_FALLBACK_LAYOUT,
): SimSnapshot {
  const bookMeta = findBookMeta(v1.bookBookmark.title);
  const totalPages = bookMeta?.pages ?? 352;
  const currentPage = pageFromPct(v1.bookBookmark.progressPct, totalPages);

  let readingSession: ReadingSession | null = null;
  if (v1.readingSession) {
    const sessMeta = findBookMeta(v1.readingSession.title);
    const sessPages = sessMeta?.pages ?? totalPages;
    readingSession = {
      title: v1.readingSession.title,
      author: v1.readingSession.author,
      totalPages: sessPages,
      currentPage: pageFromPct(v1.readingSession.progressPct, sessPages),
      progressPct: v1.readingSession.progressPct,
      sessionTargetMinutes: v1.readingSession.sessionTargetMinutes,
      sessionElapsedMinutes: v1.readingSession.sessionElapsedMinutes,
    };
  }

  const rng = new Mulberry32(v1.rngState);
  const pet = createInitialPetSnapshot(
    v1.canonicalTimeMs,
    layout,
    v1.resident.state,
    rng,
  );

  return {
    version: 3,
    canonicalTimeMs: v1.canonicalTimeMs,
    rngState: v1.rngState,
    residentName: 'Elliot',
    resident: {
      state: v1.resident.state,
      currentRoomId: v1.resident.currentRoomId,
      targetAnchorId: v1.resident.targetAnchorId,
      flavorText: v1.resident.flavorText,
      needs: v1.resident.needs,
      activityStartedAtMs: v1.resident.activityStartedAtMs,
      nudgeLockUntilMs: v1.resident.nudgeLockUntilMs,
      commitmentUntilMs: v1.resident.activityStartedAtMs
        ? v1.resident.activityStartedAtMs + 25 * 60_000
        : v1.canonicalTimeMs + 25 * 60_000,
      cooldowns: {},
      lastDecision: null,
    },
    pet,
    recentEvents: [],
    tvSession: v1.tvSession,
    readingSession,
    bookBookmark: {
      title: v1.bookBookmark.title,
      author: v1.bookBookmark.author,
      currentPage,
      totalPages,
      progressPct: v1.bookBookmark.progressPct,
    },
  };
}

export function migrateSnapshotV2ToV3(
  v2: LegacySnapshotV2,
  layout: WorldLayout = DEFAULT_FALLBACK_LAYOUT,
): SimSnapshot {
  const rng = new Mulberry32(v2.rngState);
  const pet = createInitialPetSnapshot(
    v2.canonicalTimeMs,
    layout,
    v2.resident.state,
    rng,
  );

  return {
    version: 3,
    canonicalTimeMs: v2.canonicalTimeMs,
    rngState: v2.rngState,
    residentName: 'Elliot',
    resident: v2.resident,
    pet,
    recentEvents: v2.recentEvents,
    tvSession: v2.tvSession,
    readingSession: v2.readingSession,
    bookBookmark: v2.bookBookmark,
  };
}

export function parseOrMigrateSnapshot(
  raw: unknown,
  layout?: WorldLayout,
): SimSnapshot | null {
  if (isValidSimSnapshot(raw)) {
    return raw;
  }
  if (isValidV2(raw)) {
    return migrateSnapshotV2ToV3(raw, layout);
  }
  if (
    hasValidBaseFields(raw) &&
    (raw as { version?: number }).version === 1
  ) {
    return migrateSnapshotV1ToV3(raw, layout);
  }
  return null;
}

export function readLegacyBookmark(): BookBookmark | undefined {
  try {
    const raw = window.localStorage.getItem(LEGACY_BOOKMARK_STORAGE_KEY);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as Partial<LegacyBookmarkV1>;
    if (
      typeof parsed.title === 'string' &&
      typeof parsed.author === 'string' &&
      isFiniteNumber(parsed.progressPct) &&
      isKnownBookTitle(parsed.title)
    ) {
      const meta = findBookMeta(parsed.title);
      const totalPages = meta?.pages ?? 352;
      const pct = Math.min(99.5, Math.max(0, parsed.progressPct));
      return {
        title: parsed.title,
        author: parsed.author,
        totalPages,
        currentPage: pageFromPct(pct, totalPages),
        progressPct: pct,
      };
    }
  } catch {
    // Ignore storage access errors
  }
  return undefined;
}

export function loadSimSnapshot(
  fallbackFactory: (legacyBookmark?: BookBookmark) => SimSnapshot,
  layout?: WorldLayout,
): SimSnapshot {
  try {
    const raw = window.localStorage.getItem(SIM_SNAPSHOT_STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      const resolved = parseOrMigrateSnapshot(parsed, layout);
      if (resolved) {
        if ((parsed as { version?: number })?.version !== 3) {
          saveSimSnapshot(resolved);
        }
        return resolved;
      }
    }
  } catch {
    // Ignore storage or JSON parse errors and fall back cleanly
  }

  const legacyBookmark = readLegacyBookmark();
  const initial = fallbackFactory(legacyBookmark);
  saveSimSnapshot(initial);
  return initial;
}

export function saveSimSnapshot(snapshot: SimSnapshot): void {
  try {
    window.localStorage.setItem(
      SIM_SNAPSHOT_STORAGE_KEY,
      JSON.stringify(snapshot),
    );
  } catch {
    // Ignore quota / privacy mode failures
  }
}

export function createThrottledSnapshotSaver(minIntervalMs = 10_000): {
  maybeSave: (snapshot: SimSnapshot, nowMs?: number) => void;
  flush: (snapshot: SimSnapshot, nowMs?: number) => void;
} {
  let lastSavedAtMs = 0;

  const flush = (snapshot: SimSnapshot, nowMs = Date.now()) => {
    saveSimSnapshot(snapshot);
    lastSavedAtMs = nowMs;
  };

  const maybeSave = (snapshot: SimSnapshot, nowMs = Date.now()) => {
    if (nowMs - lastSavedAtMs >= minIntervalMs) {
      flush(snapshot, nowMs);
    }
  };

  return { maybeSave, flush };
}
