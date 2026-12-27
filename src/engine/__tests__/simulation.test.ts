import { describe, expect, it } from 'vitest';
import { Mulberry32 } from '../core/rng';
import {
  catchUpSimulation,
  createInitialSnapshot,
  stepSimulation,
  type SimStepParams,
} from '../core/simulation';
import {
  isValidSimSnapshot,
  parseOrMigrateSnapshot,
  type LegacySnapshotV1,
  type LegacySnapshotV2,
} from '../persistence';
import { useSimStore } from '../simStore';
import type { ResidentState } from '../types';
import { findPath, type WorldLayout } from '../world/layout';

const mockFlavor: Record<ResidentState, string[]> = {
  SLEEP: ['Sleeping peacefully'],
  BREW_DRINK: ['Brewing tea'],
  COOK: ['Simmering soup'],
  EAT: ['Eating lunch'],
  READ: ['Reading a chapter'],
  WATCH_TV: ['Watching an episode'],
  STRETCH: ['Stretching by the window'],
  WINDOW_GAZE: ['Watching the horizon'],
};

const singleRoomLayout: WorldLayout = {
  rooms: [
    {
      id: 'main',
      name: 'Main Room',
      isOutdoor: false,
      bounds: { min: [-3.5, -3.5], max: [3.5, 3.5] },
    },
  ],
  anchors: [
    { id: 'anchor-bed', roomId: 'main', slot: 'bed', position: [-2, 0.5, 2], rotationY: 0, affordances: ['sleep'] },
    { id: 'anchor-stove', roomId: 'main', slot: 'stove', position: [-2, 0, -2], rotationY: 0, affordances: ['cook'] },
    { id: 'anchor-counter', roomId: 'main', slot: 'counter', position: [-2, 0, -1], rotationY: 0, affordances: ['brew'] },
    { id: 'anchor-table', roomId: 'main', slot: 'table', position: [0, 0, 2], rotationY: 0, affordances: ['eat'] },
    { id: 'anchor-couch', roomId: 'main', slot: 'couch', position: [2, 0, -1], rotationY: 0, affordances: ['watch_tv'] },
    { id: 'anchor-armchair', roomId: 'main', slot: 'armchair', position: [2, 0, 1.5], rotationY: 0, affordances: ['read'] },
    { id: 'anchor-window', roomId: 'main', slot: 'window', position: [0, 0, -2.5], rotationY: 0, affordances: ['window', 'stretch'] },
  ],
  waypoints: [
    {
      id: 'wp-center',
      roomId: 'main',
      position: [0, 0, 0],
      neighbors: [
        'anchor-bed',
        'anchor-stove',
        'anchor-counter',
        'anchor-table',
        'anchor-couch',
        'anchor-armchair',
        'anchor-window',
      ],
    },
  ],
};

const testParams: SimStepParams = {
  geo: { lat: 39.6243, lon: 19.9217, timezone: 'Europe/Athens' },
  flavorMap: mockFlavor,
  layout: singleRoomLayout,
};

describe('SimSnapshot v3, v1/v2->v3 migration, 6h dual-agent catch-up & Time Peek isolation', () => {
  it('produces identical sequences from Mulberry32 with the same seed', () => {
    const a = new Mulberry32(20261227);
    const b = new Mulberry32(20261227);

    const seqA = Array.from({ length: 12 }, () => a.next());
    const seqB = Array.from({ length: 12 }, () => b.next());
    expect(seqA).toEqual(seqB);
    expect(a.getState()).toBe(b.getState());
  });

  it('round-trips SimSnapshot v3 through JSON serialization deterministically', () => {
    const startMs = new Date('2026-05-10T17:00:00Z').getTime();
    const snap = createInitialSnapshot(startMs, 4242, testParams);
    const roundTripped = JSON.parse(JSON.stringify(snap)) as unknown;

    expect(isValidSimSnapshot(roundTripped)).toBe(true);
    if (!isValidSimSnapshot(roundTripped)) return;

    const nextFromOrig = stepSimulation(snap, 15, testParams);
    const nextFromJson = stepSimulation(roundTripped, 15, testParams);
    expect(nextFromJson).toEqual(nextFromOrig);
  });

  it('migrates SimSnapshot v1 and v2 to v3 cleanly while preserving Elliot state and initializing Sophia', () => {
    const v1: LegacySnapshotV1 = {
      version: 1,
      canonicalTimeMs: 1_770_000_000_000,
      rngState: 987654,
      resident: {
        state: 'READ',
        currentRoomId: 'main',
        targetAnchorId: 'anchor-armchair',
        flavorText: 'Reading in the sunroom',
        needs: { energy: 66, hunger: 72, comfort: 81, leisure: 79 },
        activityStartedAtMs: 1_769_999_000_000,
        nudgeLockUntilMs: 0,
      },
      tvSession: null,
      readingSession: {
        title: 'Witches Abroad',
        author: 'Terry Pratchett',
        progressPct: 50,
        sessionTargetMinutes: 35,
        sessionElapsedMinutes: 12,
      },
      bookBookmark: {
        title: 'Witches Abroad',
        author: 'Terry Pratchett',
        progressPct: 50,
      },
    };

    const migratedV1 = parseOrMigrateSnapshot(v1, singleRoomLayout);
    expect(migratedV1).not.toBeNull();
    if (!migratedV1) return;

    expect(migratedV1.version).toBe(3);
    expect(migratedV1.residentName).toBe('Elliot');
    expect(migratedV1.pet.name).toBe('Sophia');
    expect(migratedV1.rngState).toBe(987654);
    expect(migratedV1.resident.needs).toEqual(v1.resident.needs);
    expect(migratedV1.bookBookmark.currentPage).toBe(176);

    const v2: LegacySnapshotV2 = {
      version: 2,
      canonicalTimeMs: 1_770_000_000_000,
      rngState: 456123,
      resident: {
        state: 'COOK',
        currentRoomId: 'main',
        targetAnchorId: 'anchor-stove',
        flavorText: 'Simmering soup',
        needs: { energy: 70, hunger: 55, comfort: 80, leisure: 75 },
        activityStartedAtMs: 1_769_999_500_000,
        nudgeLockUntilMs: 0,
        commitmentUntilMs: 1_770_001_000_000,
        cooldowns: {},
        lastDecision: null,
      },
      recentEvents: [],
      tvSession: null,
      readingSession: null,
      bookBookmark: {
        title: 'Witches Abroad',
        author: 'Terry Pratchett',
        currentPage: 176,
        totalPages: 352,
        progressPct: 50,
      },
    };

    const migratedV2 = parseOrMigrateSnapshot(v2, singleRoomLayout);
    expect(migratedV2).not.toBeNull();
    if (!migratedV2) return;

    expect(migratedV2.version).toBe(3);
    expect(migratedV2.rngState).toBe(456123);
    expect(migratedV2.resident.needs).toEqual(v2.resident.needs);
    expect(migratedV2.bookBookmark).toEqual(v2.bookBookmark);
    expect(migratedV2.pet.name).toBe('Sophia');
    expect(migratedV2.pet.state).toBe('KITCHEN_SUPERVISE');
  });

  it('deterministically catches up both Elliot and Sophia across a 6-hour offline gap', () => {
    const startMs = new Date('2026-05-10T14:00:00Z').getTime();
    const sixHoursLaterMs = startMs + 6 * 60 * 60 * 1000;
    const initialA = createInitialSnapshot(startMs, 888, testParams);
    const initialB = createInitialSnapshot(startMs, 888, testParams);

    const caughtUpA = catchUpSimulation(initialA, sixHoursLaterMs, testParams);
    const caughtUpB = catchUpSimulation(initialB, sixHoursLaterMs, testParams);

    expect(caughtUpA).toEqual(caughtUpB);
    expect(caughtUpA.canonicalTimeMs).toBe(sixHoursLaterMs);
    expect(caughtUpA.recentEvents.length).toBeGreaterThanOrEqual(2);
    expect(caughtUpA.pet.recentEvents.length).toBeGreaterThanOrEqual(2);
    expect(caughtUpA.resident.lastDecision).not.toBeNull();
    expect(caughtUpA.pet.lastDecision).not.toBeNull();
  });

  it('guarantees Time Peek scrub never mutates canonical simulation state', () => {
    const store = useSimStore.getState();
    const beforeSnapshot = JSON.stringify(store.snapshot);

    store.setTimeMode('SCRUB');
    store.setScrubHour(2.5);
    store.setScrubHour(21.75);
    store.setTimeMode('LIVE');

    const afterSnapshot = JSON.stringify(useSimStore.getState().snapshot);
    expect(afterSnapshot).toBe(beforeSnapshot);
  });

  it('routes across a mock 2-room layout connected by a doorway portal via BFS', () => {
    const twoRoomLayout: WorldLayout = {
      rooms: [
        { id: 'kitchen', name: 'Kitchen', isOutdoor: false, bounds: { min: [-4, -4], max: [0, 4] } },
        { id: 'bedroom', name: 'Bedroom', isOutdoor: false, bounds: { min: [0, -4], max: [4, 4] } },
      ],
      anchors: [
        { id: 'anchor-stove', roomId: 'kitchen', slot: 'stove', position: [-3, 0, -2], rotationY: 0, affordances: ['cook'] },
        { id: 'anchor-bed', roomId: 'bedroom', slot: 'bed', position: [3, 0.5, 2], rotationY: 0, affordances: ['sleep'] },
      ],
      waypoints: [
        { id: 'wp-kitchen', roomId: 'kitchen', position: [-1.5, 0, 0], neighbors: ['anchor-stove', 'wp-door'] },
        { id: 'wp-door', roomId: 'kitchen', position: [0, 0, 0], neighbors: ['wp-kitchen', 'wp-bedroom'] },
        { id: 'wp-bedroom', roomId: 'bedroom', position: [1.5, 0, 0], neighbors: ['wp-door', 'anchor-bed'] },
      ],
    };

    const path = findPath(twoRoomLayout, [-3, 0, -2], 'anchor-bed');
    expect(path).toEqual([
      [-1.5, 0, 0],
      [0, 0, 0],
      [1.5, 0, 0],
      [3, 0.5, 2],
    ]);
  });
});
