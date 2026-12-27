import { describe, expect, it } from 'vitest';
import { rankCandidates } from '../primitives/criteria';
import { evaluateHysteresis } from '../primitives/hysteresis';
import { circadianWindowScore, periodicDistance } from '../primitives/periodic';
import { evaluateContextualRules } from '../primitives/rules';

describe('ported engine primitives', () => {
  it('computes periodicDistance accurately across midnight wrap-around', () => {
    expect(periodicDistance(23.5, 0.5, 24)).toBeCloseTo(1.0, 6);
    expect(periodicDistance(0.5, 23.5, 24)).toBeCloseTo(1.0, 6);
    expect(periodicDistance(2, 14, 24)).toBeCloseTo(12.0, 6);

    const lateNight = circadianWindowScore(23.5, 0.5, 4, 24);
    expect(lateNight).toBeGreaterThan(0.8);
  });

  it('ranks candidates and honors neutral, exclude, and renormalize missing-data policies', () => {
    const criteria = [
      { key: 'fit', weight: 0.6 },
      { key: 'weather', weight: 0.4 },
    ];
    const candidates = [
      { id: 'A', metrics: { fit: 0.9, weather: 0.8 } },
      { id: 'B', metrics: { fit: 0.95, weather: null } },
      { id: 'C', metrics: { fit: 0.2, weather: 0.2 } },
    ];

    const excluded = rankCandidates(candidates, criteria, {
      missingPolicy: 'exclude',
      normalization: 'unit',
    });
    expect(excluded.map((r) => r.id)).toEqual(['A', 'C']);

    const neutral = rankCandidates(candidates, criteria, {
      missingPolicy: 'neutral',
      normalization: 'unit',
    });
    const bNeutral = neutral.find((r) => r.id === 'B')!;
    // fit: 0.95 * 0.6 = 0.57, weather neutral 0.5 * 0.4 = 0.20 -> 0.77
    expect(bNeutral.score).toBeCloseTo(0.77, 5);

    const renormalized = rankCandidates(candidates, criteria, {
      missingPolicy: 'renormalize',
      normalization: 'unit',
    });
    const bRenorm = renormalized.find((r) => r.id === 'B')!;
    // Only fit counts, so score = 0.95
    expect(bRenorm.score).toBeCloseTo(0.95, 5);
  });

  it('evaluates contextual rules with guard predicates and traces', () => {
    const res = evaluateContextualRules(
      [
        {
          id: 'rain-guard',
          description: 'Stay inside during rain',
          guards: [{ field: 'isRaining', op: 'truthy' }],
          blockOutdoor: true,
        },
        {
          id: 'cook-eat',
          description: 'Eat after cooking',
          guards: [{ field: 'justCooked', op: 'eq', operand: true }],
          targetStates: ['EAT'],
          scoreBonus: 0.9,
          overridePriority: 90,
        },
      ],
      { isRaining: true, justCooked: true },
    );

    expect(res.blockOutdoor).toBe(true);
    expect(res.overrideTarget).toBe('EAT');
    expect(res.overridePriority).toBe(90);
    expect(res.scoreBonuses.EAT).toBe(0.9);
    expect(res.traces.every((t) => t.status === 'matched')).toBe(true);
  });

  it('prevents activity flickering via hysteresis while allowing natural breaks and large margins', () => {
    const nowMs = 1_000_000;

    // Near-tied challenger does not break hysteresis
    const stay = evaluateHysteresis({
      currentState: 'READ',
      currentScore: 0.62,
      challengerState: 'WATCH_TV',
      challengerScore: 0.68,
      nowMs,
      commitmentUntilMs: nowMs - 1000,
      naturalBreak: false,
      criticalOverride: false,
      switchMargin: 0.14,
      cooldowns: {},
    });
    expect(stay.shouldSwitch).toBe(false);
    expect(stay.nextState).toBe('READ');

    // Natural break allows switching even without a massive margin
    const onBreak = evaluateHysteresis({
      currentState: 'READ',
      currentScore: 0.62,
      challengerState: 'BREW_DRINK',
      challengerScore: 0.64,
      nowMs,
      commitmentUntilMs: nowMs - 1000,
      naturalBreak: true,
      criticalOverride: false,
      switchMargin: 0.14,
      cooldowns: {},
    });
    expect(onBreak.shouldSwitch).toBe(true);
    expect(onBreak.nextState).toBe('BREW_DRINK');

    // Large score margin beats commitment-expired hysteresis
    const bigMargin = evaluateHysteresis({
      currentState: 'READ',
      currentScore: 0.5,
      challengerState: 'WATCH_TV',
      challengerScore: 0.72,
      nowMs,
      commitmentUntilMs: nowMs - 1000,
      naturalBreak: false,
      criticalOverride: false,
      switchMargin: 0.14,
      cooldowns: {},
    });
    expect(bigMargin.shouldSwitch).toBe(true);
    expect(bigMargin.nextState).toBe('WATCH_TV');
  });
});
