import type { ResidentState } from '../types';
import type { CircadianPeak } from './periodic';

export interface ResidentProfile {
  readonly id: string;
  readonly name: string;
  readonly version: string;
  readonly switchMargin: number;
  readonly criteriaWeights: {
    readonly circadianFit: number;
    readonly needUrgency: number;
    readonly weatherAffinity: number;
    readonly novelty: number;
    readonly rngJitter: number;
  };
  readonly dwellMinutes: Record<
    ResidentState,
    { readonly min: number; readonly max: number }
  >;
  readonly cooldownMinutes: Partial<Record<ResidentState, number>>;
  readonly circadianPeaks: Record<ResidentState, readonly CircadianPeak[]>;
}

export const DEFAULT_COZY_PROFILE: ResidentProfile = Object.freeze({
  id: 'cozy-homebody',
  name: 'Cozy Homebody',
  version: '1.0.0',
  switchMargin: 0.14,
  criteriaWeights: Object.freeze({
    circadianFit: 0.36,
    needUrgency: 0.38,
    weatherAffinity: 0.11,
    novelty: 0.1,
    rngJitter: 0.05,
  }),
  dwellMinutes: Object.freeze({
    SLEEP: { min: 360, max: 460 },
    BREW_DRINK: { min: 18, max: 30 },
    COOK: { min: 25, max: 40 },
    EAT: { min: 22, max: 38 },
    READ: { min: 18, max: 48 },
    WATCH_TV: { min: 22, max: 66 },
    STRETCH: { min: 12, max: 22 },
    WINDOW_GAZE: { min: 15, max: 32 },
  }),
  cooldownMinutes: Object.freeze({
    SLEEP: 120,
    BREW_DRINK: 75,
    COOK: 120,
    EAT: 90,
    READ: 45,
    WATCH_TV: 60,
    STRETCH: 90,
    WINDOW_GAZE: 50,
  }),
  circadianPeaks: Object.freeze({
    SLEEP: [{ peakHour: 2.5, halfWidth: 4.8, weight: 1.0 }],
    STRETCH: [
      { peakHour: 7.25, halfWidth: 1.4, weight: 0.92 },
      { peakHour: 15.75, halfWidth: 1.4, weight: 0.72 },
    ],
    BREW_DRINK: [
      { peakHour: 8.0, halfWidth: 1.8, weight: 0.95 },
      { peakHour: 15.75, halfWidth: 1.8, weight: 0.85 },
    ],
    COOK: [
      { peakHour: 8.2, halfWidth: 1.2, weight: 0.78 },
      { peakHour: 12.4, halfWidth: 1.3, weight: 0.88 },
      { peakHour: 18.0, halfWidth: 1.5, weight: 0.95 },
    ],
    EAT: [
      { peakHour: 8.75, halfWidth: 1.2, weight: 0.75 },
      { peakHour: 13.0, halfWidth: 1.3, weight: 0.85 },
      { peakHour: 18.75, halfWidth: 1.5, weight: 0.92 },
    ],
    READ: [
      { peakHour: 10.2, halfWidth: 2.2, weight: 0.86 },
      { peakHour: 14.5, halfWidth: 2.4, weight: 0.88 },
      { peakHour: 22.3, halfWidth: 1.6, weight: 0.82 },
    ],
    WINDOW_GAZE: [
      { peakHour: 11.0, halfWidth: 1.8, weight: 0.74 },
      { peakHour: 17.1, halfWidth: 1.8, weight: 0.9 },
    ],
    WATCH_TV: [{ peakHour: 20.5, halfWidth: 2.4, weight: 0.96 }],
  }),
});
