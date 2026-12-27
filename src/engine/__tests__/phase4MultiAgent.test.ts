import { describe, expect, it } from 'vitest';
import { corfuVillaSkin } from '../../skins/corfuVilla';
import { hekateCabinSkin } from '../../skins/hekateCabin';
import { pickRoomAwareFlavor } from '../behavior/brain';
import {
  computeSafePetOffset,
  evaluateNextPetActivity,
} from '../behavior/petBrain';
import { Mulberry32 } from '../core/rng';
import type { WeatherData } from '../types';

const sunnyWeather: WeatherData = {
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
  temperatureF: 44,
  condition: 'Rain',
  weatherCode: 61,
  cloudCover: 92,
  isRaining: true,
  isSnowing: false,
  isFallback: false,
  fetchedAtMs: 0,
};

describe('Phase 4 room-aware flavor & Sophia autonomous pet brain', () => {
  it('never picks outdoorFlavor lines for indoor anchors and prefers outdoorFlavor outside', () => {
    const rng = new Mulberry32(1010);
    const hekateIndoorAnchor = hekateCabinSkin.worldLayout.anchors.find(
      (a) => a.id === 'anchor-armchair',
    )!;
    const hekateOutdoorAnchor = hekateCabinSkin.worldLayout.anchors.find(
      (a) => a.id === 'anchor-porch-chair',
    )!;

    for (let i = 0; i < 15; i++) {
      const indoorLine = pickRoomAwareFlavor({
        flavorMap: hekateCabinSkin.flavor,
        outdoorFlavorMap: hekateCabinSkin.outdoorFlavor,
        state: 'READ',
        anchor: hekateIndoorAnchor,
        layout: hekateCabinSkin.worldLayout,
        rng,
      });
      expect(hekateCabinSkin.outdoorFlavor?.READ).not.toContain(indoorLine);
      expect(hekateCabinSkin.flavor.READ).toContain(indoorLine);

      const outdoorLine = pickRoomAwareFlavor({
        flavorMap: hekateCabinSkin.flavor,
        outdoorFlavorMap: hekateCabinSkin.outdoorFlavor,
        state: 'READ',
        anchor: hekateOutdoorAnchor,
        layout: hekateCabinSkin.worldLayout,
        rng,
      });
      expect(hekateCabinSkin.outdoorFlavor?.READ).toContain(outdoorLine);
    }
  });

  it('triggers Sophia kitchen_supervise_trigger when Elliot starts cooking', () => {
    const rng = new Mulberry32(2020);
    const nowMs = 40_000_000;

    const decision = evaluateNextPetActivity({
      currentState: 'NAP_HEARTH',
      currentRoomId: 'living-kitchen',
      currentAnchorId: 'anchor-armchair',
      currentOffset: [0.8, -0.4],
      localHour: 18,
      sunAltitudeDeg: 15,
      nowMs,
      needs: { energy: 80, hunger: 55, curiosity: 70, coziness: 80 },
      layout: corfuVillaSkin.worldLayout,
      weather: sunnyWeather,
      residentState: 'COOK',
      residentRoomId: 'living-kitchen',
      residentAnchorId: 'anchor-stove',
      residentRoomChanged: false,
      commitmentUntilMs: nowMs + 20 * 60_000,
      cooldowns: {},
      rng,
    });

    expect(decision.shouldTransition).toBe(true);
    expect(decision.nextState).toBe('KITCHEN_SUPERVISE');
    expect(decision.trace?.firedRules).toContain('kitchen_supervise_trigger');
  });

  it('blocks Sophia from outdoor sunbathing in rain/cold/night and triggers pet_retreat_indoors', () => {
    const rng = new Mulberry32(3030);
    const nowMs = 60_000_000;

    const decision = evaluateNextPetActivity({
      currentState: 'NAP_SUNBEAM',
      currentRoomId: 'sea-terrace',
      currentAnchorId: 'anchor-terrace-lounger',
      currentOffset: [-0.6, 0.4],
      localHour: 14,
      sunAltitudeDeg: 38,
      nowMs,
      needs: { energy: 70, hunger: 70, curiosity: 70, coziness: 70 },
      layout: corfuVillaSkin.worldLayout,
      weather: coldRainyWeather,
      residentState: 'READ',
      residentRoomId: 'living-kitchen',
      residentAnchorId: 'anchor-armchair',
      residentRoomChanged: false,
      commitmentUntilMs: nowMs + 25 * 60_000,
      cooldowns: {},
      rng,
    });

    expect(decision.shouldTransition).toBe(true);
    expect(decision.nextAnchor.roomId).not.toBe('sea-terrace');
    expect(decision.trace?.firedRules).toContain('pet_retreat_indoors');
  });

  it('clamps Sophia non-overlapping floor offset safely inside room bounds', () => {
    const rng = new Mulberry32(4040);
    for (const anchor of corfuVillaSkin.worldLayout.anchors) {
      const room = corfuVillaSkin.worldLayout.rooms.find(
        (r) => r.id === anchor.roomId,
      )!;
      const [ox, oz] = computeSafePetOffset(
        anchor,
        corfuVillaSkin.worldLayout,
        rng,
      );
      const px = anchor.position[0] + ox;
      const pz = anchor.position[2] + oz;
      expect(px).toBeGreaterThanOrEqual(room.bounds.min[0] + 0.4);
      expect(px).toBeLessThanOrEqual(room.bounds.max[0] - 0.4);
      expect(pz).toBeGreaterThanOrEqual(room.bounds.min[1] + 0.4);
      expect(pz).toBeLessThanOrEqual(room.bounds.max[1] - 0.4);
    }
  });
});
