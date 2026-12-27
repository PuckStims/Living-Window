import { describe, expect, it } from 'vitest';
import {
  buildDateForLocalHour,
  computeSunEnvironment,
  getLocalHourFloat,
} from '../environment';

describe('environment timezone & suncalc helpers', () => {
  it('round-trips buildDateForLocalHour and getLocalHourFloat across winter and summer dates', () => {
    const timezones = ['Europe/Athens', 'America/Los_Angeles'];
    const referenceDates = [
      new Date('2026-01-15T12:00:00Z'), // Winter (standard time)
      new Date('2026-07-15T12:00:00Z'), // Summer (DST)
    ];
    const targetHours = [0.5, 6.25, 13.75, 20.5];

    for (const tz of timezones) {
      for (const ref of referenceDates) {
        for (const hour of targetHours) {
          const built = buildDateForLocalHour(tz, hour, ref);
          const roundTrip = getLocalHourFloat(built, tz);
          expect(roundTrip).toBeCloseTo(hour, 2);
        }
      }
    }
  });

  it('toggles lampsOn strictly when sun altitude drops below 6 degrees', () => {
    const corfuGeo = {
      lat: 39.6243,
      lon: 19.9217,
      timezone: 'Europe/Athens',
    };
    const refDate = new Date('2026-06-21T12:00:00Z');

    // Solar noon in summer is well above 6 degrees -> lamps off
    const noonEnv = computeSunEnvironment(
      corfuGeo,
      'SCRUB',
      13.5,
      undefined,
      refDate,
    );
    expect(noonEnv.altitudeDeg).toBeGreaterThan(6);
    expect(noonEnv.lampsOn).toBe(false);

    // Midnight is well below 6 degrees -> lamps on
    const midnightEnv = computeSunEnvironment(
      corfuGeo,
      'SCRUB',
      0.5,
      undefined,
      refDate,
    );
    expect(midnightEnv.altitudeDeg).toBeLessThan(6);
    expect(midnightEnv.lampsOn).toBe(true);

    // Fine scan across morning golden hour to assert the 6-degree invariant directly
    for (let h = 5.5; h <= 8.5; h += 0.25) {
      const env = computeSunEnvironment(corfuGeo, 'SCRUB', h, undefined, refDate);
      expect(env.lampsOn).toBe(env.altitudeDeg < 6);
    }
  });
});
