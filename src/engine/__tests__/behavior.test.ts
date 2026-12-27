import { describe, expect, it } from 'vitest';
import {
  evaluateNextActivity,
  getEligibleAnchorsForState,
} from '../behavior/brain';
import { Mulberry32 } from '../core/rng';
import type { WeatherData } from '../types';
import type { WorldLayout } from '../world/layout';

const multiRoomTestLayout: WorldLayout = {
  rooms: [
    { id: 'main', name: 'Main Room', isOutdoor: false, bounds: { min: [-3.5, -3.5], max: [3.5, 3.5] } },
    { id: 'patio', name: 'Garden Patio', isOutdoor: true, bounds: { min: [-3.5, -7], max: [3.5, -3.5] } },
  ],
  anchors: [
    { id: 'anchor-bed', roomId: 'main', slot: 'bed', position: [-2, 0.5, 2], rotationY: 0, affordances: ['sleep'] },
    { id: 'anchor-stove', roomId: 'main', slot: 'stove', position: [-2, 0, -2], rotationY: 0, affordances: ['cook'] },
    { id: 'anchor-counter', roomId: 'main', slot: 'counter', position: [-2, 0, -1], rotationY: 0, affordances: ['brew'] },
    { id: 'anchor-table', roomId: 'main', slot: 'table', position: [0, 0, 2], rotationY: 0, affordances: ['eat'] },
    { id: 'anchor-couch', roomId: 'main', slot: 'couch', position: [2, 0, -1], rotationY: 0, affordances: ['watch_tv'] },
    { id: 'anchor-armchair', roomId: 'main', slot: 'armchair', position: [2, 0, 1.5], rotationY: 0, affordances: ['read'] },
    { id: 'anchor-patio-gaze', roomId: 'patio', position: [0, 0, -5], rotationY: Math.PI, affordances: ['window', 'stretch'] },
    { id: 'anchor-window-inside', roomId: 'main', slot: 'window', position: [0, 0, -2.5], rotationY: Math.PI, affordances: ['window', 'stretch'] },
  ],
  waypoints: [
    { id: 'wp-center', roomId: 'main', position: [0, 0, 0], neighbors: ['anchor-bed', 'anchor-armchair', 'anchor-window-inside'] },
  ],
};

const rainyWeather: WeatherData = {
  temperatureF: 48,
  condition: 'Rain',
  weatherCode: 61,
  cloudCover: 90,
  isRaining: true,
  isSnowing: false,
  isFallback: false,
  fetchedAtMs: 0,
};

describe('needs-driven autonomous decision brain', () => {
  it('blocks outdoor anchors in rain/cold weather', () => {
    const clearAnchors = getEligibleAnchorsForState(multiRoomTestLayout, 'WINDOW_GAZE', false);
    expect(clearAnchors.some((a) => a.roomId === 'patio')).toBe(true);

    const rainyAnchors = getEligibleAnchorsForState(multiRoomTestLayout, 'WINDOW_GAZE', true);
    expect(rainyAnchors.some((a) => a.roomId === 'patio')).toBe(false);
    expect(rainyAnchors.every((a) => a.roomId === 'main')).toBe(true);
  });

  it('triggers critical sleep override when energy drops below 15', () => {
    const rng = new Mulberry32(101);
    const nowMs = 10_000_000;
    const out = evaluateNextActivity({
      currentState: 'READ',
      currentRoomId: 'main',
      currentAnchorId: 'anchor-armchair',
      localHour: 15,
      nowMs,
      needs: { energy: 11, hunger: 75, comfort: 70, leisure: 70 },
      layout: multiRoomTestLayout,
      weather: rainyWeather,
      readingSession: null,
      tvEpisodeJustEnded: false,
      commitmentUntilMs: nowMs + 15 * 60_000, // even mid-commitment!
      cooldowns: {},
      rng,
    });

    expect(out.shouldTransition).toBe(true);
    expect(out.nextState).toBe('SLEEP');
    expect(out.trace?.firedRules).toContain('fatigue-safety');
  });

  it('chains COOK -> EAT continuity bonus when cooking commitment completes', () => {
    const rng = new Mulberry32(202);
    const nowMs = 20_000_000;
    const out = evaluateNextActivity({
      currentState: 'COOK',
      currentRoomId: 'main',
      currentAnchorId: 'anchor-stove',
      localHour: 18.5,
      nowMs,
      needs: { energy: 75, hunger: 32, comfort: 75, leisure: 75 },
      layout: multiRoomTestLayout,
      readingSession: null,
      tvEpisodeJustEnded: false,
      commitmentUntilMs: nowMs - 1000, // cooking finished!
      cooldowns: {},
      rng,
    });

    expect(out.shouldTransition).toBe(true);
    expect(out.nextState).toBe('EAT');
    expect(out.trace?.firedRules).toContain('cook-to-eat-continuity');
  });

  it('honors natural reading break when sessionElapsedMinutes >= sessionTargetMinutes', () => {
    const rng = new Mulberry32(303);
    const nowMs = 30_000_000;
    const out = evaluateNextActivity({
      currentState: 'READ',
      currentRoomId: 'main',
      currentAnchorId: 'anchor-armchair',
      localHour: 15.8,
      nowMs,
      needs: { energy: 76, hunger: 58, comfort: 82, leisure: 88 },
      layout: multiRoomTestLayout,
      readingSession: {
        title: 'Witches Abroad',
        author: 'Terry Pratchett',
        currentPage: 80,
        totalPages: 352,
        progressPct: 22.7,
        sessionTargetMinutes: 30,
        sessionElapsedMinutes: 30,
      },
      tvEpisodeJustEnded: false,
      commitmentUntilMs: nowMs + 60 * 60_000,
      cooldowns: {},
      rng,
    });

    expect(out.shouldTransition).toBe(true);
    expect(out.nextState).not.toBe('READ');
    expect(out.naturalBreakReason).toBe('Finished a cozy reading block');
    expect(out.nextCooldowns.READ).toBeGreaterThan(nowMs);
  });
});
