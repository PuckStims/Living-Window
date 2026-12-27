import { describe, expect, it } from 'vitest';
import { corfuVillaSkin } from '../../skins/corfuVilla';
import { hekateCabinSkin } from '../../skins/hekateCabin';
import {
  evaluateNextActivity,
  isOutdoorBlocked,
  isPleasantDaylight,
  selectAnchorForActivity,
} from '../behavior/brain';
import { Mulberry32 } from '../core/rng';
import type { WeatherData } from '../types';
import { findPath, validateWorldLayout, type WorldLayout } from '../world/layout';
import { sampleTerrainHeight } from '../world/noise';
import {
  CORFU_TERRAIN_CONFIG,
  HEKATE_TERRAIN_CONFIG,
} from '../world/terrainPresets';

const mildSunnyWeather: WeatherData = {
  temperatureF: 72,
  condition: 'Clear',
  weatherCode: 0,
  cloudCover: 10,
  isRaining: false,
  isSnowing: false,
  isFallback: false,
  fetchedAtMs: 0,
};

const coldRainyWeather: WeatherData = {
  temperatureF: 46,
  condition: 'Rain',
  weatherCode: 61,
  cloudCover: 90,
  isRaining: true,
  isSnowing: false,
  isFallback: false,
  fetchedAtMs: 0,
};

describe('Phase 3 multi-room skins, layout validator & outdoor-aware brain', () => {
  it('validates both corfuVilla and hekateCabin 3-zone world layouts with distinct floorplans', () => {
    const corfuCheck = validateWorldLayout(corfuVillaSkin.worldLayout);
    const hekateCheck = validateWorldLayout(hekateCabinSkin.worldLayout);

    expect(corfuCheck).toEqual({ valid: true, errors: [] });
    expect(hekateCheck).toEqual({ valid: true, errors: [] });

    expect(corfuVillaSkin.worldLayout.rooms.map((r) => r.id)).toEqual([
      'bedroom-alcove',
      'living-kitchen',
      'sea-terrace',
    ]);
    expect(hekateCabinSkin.worldLayout.rooms.map((r) => r.id)).toEqual([
      'kitchen-nook',
      'hearth-hall',
      'woodland-porch',
    ]);

    // Confirm layouts no longer share identical slot coordinates
    expect(corfuVillaSkin.slots.stove.position).not.toEqual(
      hekateCabinSkin.slots.stove.position,
    );
    expect(corfuVillaSkin.slots.couch.position).not.toEqual(
      hekateCabinSkin.slots.couch.position,
    );
  });

  it('rejects disconnected graphs or missing indoor affordances in validateWorldLayout', () => {
    const brokenLayout: WorldLayout = {
      rooms: [
        { id: 'r1', name: 'Room 1', isOutdoor: false, bounds: { min: [-2, -2], max: [2, 2] } },
      ],
      anchors: [
        { id: 'a1', roomId: 'r1', position: [0, 0, 0], rotationY: 0, affordances: ['sleep'] },
        { id: 'a2', roomId: 'r1', position: [1, 0, 1], rotationY: 0, affordances: ['read'] },
      ],
      waypoints: [
        { id: 'w1', roomId: 'r1', position: [0, 0, 1], neighbors: ['a1', 'missing-id'] },
      ],
    };

    const res = validateWorldLayout(brokenLayout);
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.includes('missing-id'))).toBe(true);
    expect(res.errors.some((e) => e.includes('a2'))).toBe(true);
    expect(res.errors.some((e) => e.includes('cook'))).toBe(true);
  });

  it('routes cross-room from bedroom-alcove (bed) to sea-terrace (terrace-lounger) via doorway portals', () => {
    const bedAnchor = corfuVillaSkin.worldLayout.anchors.find(
      (a) => a.id === 'anchor-bed',
    )!;
    const path = findPath(
      corfuVillaSkin.worldLayout,
      bedAnchor.position,
      'anchor-terrace-lounger',
      'bedroom-alcove',
    );

    const wpArchBedroom = corfuVillaSkin.worldLayout.waypoints.find(
      (w) => w.id === 'wp-arch-bedroom',
    )!.position;
    const wpLiving = corfuVillaSkin.worldLayout.waypoints.find(
      (w) => w.id === 'wp-living',
    )!.position;
    const wpArchTerrace = corfuVillaSkin.worldLayout.waypoints.find(
      (w) => w.id === 'wp-arch-terrace',
    )!.position;
    const wpTerrace = corfuVillaSkin.worldLayout.waypoints.find(
      (w) => w.id === 'wp-terrace',
    )!.position;
    const lounger = corfuVillaSkin.worldLayout.anchors.find(
      (a) => a.id === 'anchor-terrace-lounger',
    )!.position;

    const idxArchBed = path.indexOf(wpArchBedroom);
    const idxLiving = path.indexOf(wpLiving);
    const idxArchTerrace = path.indexOf(wpArchTerrace);
    const idxTerrace = path.indexOf(wpTerrace);
    const idxLounger = path.indexOf(lounger);

    expect(idxArchBed).toBeGreaterThanOrEqual(0);
    expect(idxLiving).toBeGreaterThan(idxArchBed);
    expect(idxArchTerrace).toBeGreaterThan(idxLiving);
    expect(idxTerrace).toBeGreaterThan(idxArchTerrace);
    expect(idxLounger).toBeGreaterThan(idxTerrace);
  });

  it('favors outdoor terrace/porch during pleasant daylight and retreats indoors in rain/cold/night', () => {
    const rng = new Mulberry32(555);
    const pleasant = isPleasantDaylight({
      weather: mildSunnyWeather,
      localHour: 14,
      sunAltitudeDeg: 45,
    });
    expect(pleasant).toBe(true);

    const corfuOutdoor = selectAnchorForActivity({
      layout: corfuVillaSkin.worldLayout,
      state: 'READ',
      blockOutdoor: false,
      preferOutdoor: true,
      rng,
    });
    expect(corfuOutdoor.roomId).toBe('sea-terrace');

    const hekateOutdoor = selectAnchorForActivity({
      layout: hekateCabinSkin.worldLayout,
      state: 'WINDOW_GAZE',
      blockOutdoor: false,
      preferOutdoor: true,
      rng,
    });
    expect(hekateOutdoor.roomId).toBe('woodland-porch');

    // Night or inclement weather blocks outdoor rooms
    expect(
      isOutdoorBlocked({ weather: mildSunnyWeather, localHour: 22, sunAltitudeDeg: -10 }),
    ).toBe(true);
    expect(
      isOutdoorBlocked({ weather: coldRainyWeather, localHour: 14, sunAltitudeDeg: 40 }),
    ).toBe(true);

    // Resident outside on sea-terrace retreats indoors immediately when rain/cold hits
    const nowMs = 50_000_000;
    const retreat = evaluateNextActivity({
      currentState: 'READ',
      currentRoomId: 'sea-terrace',
      currentAnchorId: 'anchor-terrace-lounger',
      localHour: 14,
      sunAltitudeDeg: 35,
      nowMs,
      needs: { energy: 80, hunger: 80, comfort: 80, leisure: 80 },
      layout: corfuVillaSkin.worldLayout,
      weather: coldRainyWeather,
      readingSession: null,
      tvEpisodeJustEnded: false,
      commitmentUntilMs: nowMs + 20 * 60_000,
      cooldowns: {},
      rng,
    });

    expect(retreat.shouldTransition).toBe(true);
    expect(retreat.nextAnchor.roomId).not.toBe('sea-terrace');
    expect(retreat.trace?.firedRules).toContain('retreat_indoors');
  });

  it('produces deterministic terrain elevations with exact flat house plateaus', () => {
    // Repeatability for identical coordinates & seeds
    const h1 = sampleTerrainHeight(-10.5, 4.2, CORFU_TERRAIN_CONFIG);
    const h2 = sampleTerrainHeight(-10.5, 4.2, CORFU_TERRAIN_CONFIG);
    expect(h1).toBe(h2);

    // Exact flat plateau preservation inside both home footprints
    const insideCoords: Array<[number, number]> = [
      [-4.0, 2.0],
      [0.0, 0.0],
      [4.0, -1.5],
    ];
    for (const [x, z] of insideCoords) {
      expect(sampleTerrainHeight(x, z, CORFU_TERRAIN_CONFIG)).toBe(
        CORFU_TERRAIN_CONFIG.plateauY,
      );
      expect(sampleTerrainHeight(x, z, HEKATE_TERRAIN_CONFIG)).toBe(
        HEKATE_TERRAIN_CONFIG.plateauY,
      );
    }

    // Corfu headland drops steeply down toward the seaward cove (-Z / +X)
    const seaFloorY = sampleTerrainHeight(7.5, -10.5, CORFU_TERRAIN_CONFIG);
    expect(seaFloorY).toBeLessThan(CORFU_TERRAIN_CONFIG.plateauY - 1.5);

    // Hekate stream carves below the clearing plateau
    const streamBedY = sampleTerrainHeight(8.6, -2.0, HEKATE_TERRAIN_CONFIG);
    expect(streamBedY).toBeLessThan(HEKATE_TERRAIN_CONFIG.plateauY - 0.3);
  });
});
