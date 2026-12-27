import type { RngSource } from '../core/rng';
import {
  rankCandidates,
  type CandidateInput,
  type CriterionDef,
} from '../primitives/criteria';
import { evaluateHysteresis } from '../primitives/hysteresis';
import { multiPeakCircadianScore } from '../primitives/periodic';
import { DEFAULT_COZY_PROFILE, type ResidentProfile } from '../primitives/profile';
import {
  evaluateContextualRules,
  type ContextualRule,
} from '../primitives/rules';
import type {
  ReadingSession,
  ResidentState,
  SoftNeeds,
  WeatherData,
} from '../types';
import type { AffordanceTag, AnchorNode, WorldLayout } from '../world/layout';

export interface DecisionCandidateSummary<TState extends string = ResidentState> {
  state: TState;
  score: number;
}

export interface DecisionTrace<TState extends string = ResidentState> {
  timestampMs: number;
  fromState: TState;
  toState: TState;
  reason: string;
  topCandidates: DecisionCandidateSummary<TState>[];
  firedRules: string[];
}

const ALL_STATES: readonly ResidentState[] = [
  'SLEEP',
  'BREW_DRINK',
  'COOK',
  'EAT',
  'READ',
  'WATCH_TV',
  'STRETCH',
  'WINDOW_GAZE',
];

const STATE_AFFORDANCE: Record<ResidentState, AffordanceTag> = {
  SLEEP: 'sleep',
  BREW_DRINK: 'brew',
  COOK: 'cook',
  EAT: 'eat',
  READ: 'read',
  WATCH_TV: 'watch_tv',
  STRETCH: 'stretch',
  WINDOW_GAZE: 'window',
};

const OUTDOOR_FRIENDLY_STATES: ReadonlySet<ResidentState> = new Set([
  'READ',
  'WINDOW_GAZE',
  'STRETCH',
  'BREW_DRINK',
]);

export const RESIDENT_RULES: readonly ContextualRule[] = [
  {
    id: 'weather-outdoor-guard',
    description:
      'Avoid outdoor rooms during rain, snow, cold (<52°F), or night hours',
    guards: [{ field: 'blockOutdoorContext', op: 'truthy' }],
    blockOutdoor: true,
  },
  {
    id: 'retreat_indoors',
    description: 'Head back inside when weather turns inclement, cold, or dark',
    guards: [
      { field: 'currentlyOutdoor', op: 'eq', operand: true },
      { field: 'blockOutdoorContext', op: 'truthy' },
    ],
    targetStates: ['READ', 'BREW_DRINK'],
    scoreBonus: 0.9,
    overridePriority: 110,
  },
  {
    id: 'fatigue-safety',
    description: 'Low energy (<15) prioritizes sleep',
    guards: [{ field: 'energy', op: 'lt', operand: 15 }],
    targetStates: ['SLEEP'],
    scoreBonus: 0.9,
    overridePriority: 100,
  },
  {
    id: 'hunger-safety',
    description: 'Low hunger (<22) prioritizes cooking a meal',
    guards: [
      { field: 'hunger', op: 'lt', operand: 22 },
      { field: 'justFinishedCooking', op: 'eq', operand: false },
    ],
    targetStates: ['COOK'],
    scoreBonus: 0.75,
    overridePriority: 80,
  },
  {
    id: 'cook-to-eat-continuity',
    description: 'Sit down to eat right after finishing cooking',
    guards: [{ field: 'justFinishedCooking', op: 'eq', operand: true }],
    targetStates: ['EAT'],
    scoreBonus: 0.95,
    overridePriority: 90,
  },
  {
    id: 'pleasant-outdoor-invite',
    description: 'Mild sunny daylight gently invites reading or gazing outside',
    guards: [{ field: 'pleasantDaylight', op: 'truthy' }],
    targetStates: ['READ', 'WINDOW_GAZE', 'STRETCH'],
    scoreBonus: 0.08,
  },
  {
    id: 'cozy-inclement-boost',
    description: 'Rain or snow encourages tea, reading, and indoor window gazing',
    guards: [{ field: 'isRainingOrSnowing', op: 'truthy' }],
    targetStates: ['BREW_DRINK', 'READ', 'WINDOW_GAZE'],
    scoreBonus: 0.08,
  },
];

export function isOutdoorBlocked(params: {
  weather?: WeatherData;
  localHour: number;
  sunAltitudeDeg?: number;
}): boolean {
  const { weather, localHour, sunAltitudeDeg } = params;
  if (weather && (weather.isRaining || weather.isSnowing || weather.temperatureF < 52)) {
    return true;
  }
  if (localHour >= 21 || localHour < 7) {
    return true;
  }
  if (typeof sunAltitudeDeg === 'number' && sunAltitudeDeg < 0) {
    return true;
  }
  return false;
}

export function isPleasantDaylight(params: {
  weather?: WeatherData;
  localHour: number;
  sunAltitudeDeg?: number;
}): boolean {
  const { weather, localHour, sunAltitudeDeg } = params;
  if (isOutdoorBlocked(params)) return false;
  if (localHour < 8 || localHour > 19) return false;
  if (typeof sunAltitudeDeg === 'number' && sunAltitudeDeg < 2) return false;
  if (weather && weather.temperatureF < 58) return false;
  return true;
}

export function getEligibleAnchorsForState(
  layout: WorldLayout,
  state: ResidentState,
  blockOutdoor: boolean,
): AnchorNode[] {
  const tag = STATE_AFFORDANCE[state];
  const roomById = new Map(layout.rooms.map((r) => [r.id, r]));

  return layout.anchors.filter((anchor) => {
    if (!anchor.affordances.includes(tag)) return false;
    if (blockOutdoor && roomById.get(anchor.roomId)?.isOutdoor) {
      return false;
    }
    return true;
  });
}

export function selectAnchorForActivity(params: {
  layout: WorldLayout;
  state: ResidentState;
  blockOutdoor: boolean;
  preferOutdoor: boolean;
  rng: RngSource;
}): AnchorNode {
  const { layout, state, blockOutdoor, preferOutdoor, rng } = params;
  const eligible = getEligibleAnchorsForState(layout, state, blockOutdoor);
  if (eligible.length === 0) return layout.anchors[0];

  if (preferOutdoor && OUTDOOR_FRIENDLY_STATES.has(state)) {
    const roomById = new Map(layout.rooms.map((r) => [r.id, r]));
    const outdoorPool = eligible.filter(
      (a) => roomById.get(a.roomId)?.isOutdoor === true,
    );
    if (outdoorPool.length > 0) {
      return rng.pick(outdoorPool);
    }
  }

  return rng.pick(eligible);
}

export function pickRoomAwareFlavor(params: {
  flavorMap: Record<ResidentState, string[]>;
  outdoorFlavorMap?: Partial<Record<ResidentState, string[]>>;
  state: ResidentState;
  anchor: AnchorNode;
  layout: WorldLayout;
  rng?: RngSource;
}): string {
  const { flavorMap, outdoorFlavorMap, state, anchor, layout, rng } = params;
  const isOutdoor =
    layout.rooms.find((r) => r.id === anchor.roomId)?.isOutdoor === true;
  const outdoorLines = isOutdoor ? outdoorFlavorMap?.[state] : undefined;
  const pool =
    outdoorLines && outdoorLines.length > 0 ? outdoorLines : flavorMap[state];
  if (!pool || pool.length === 0) return state.toLowerCase();
  return rng ? rng.pick(pool) : pool[0];
}

function computeNeedUrgency(state: ResidentState, needs: SoftNeeds): number {
  const lowEnergy = (100 - needs.energy) / 100;
  const lowHunger = (100 - needs.hunger) / 100;
  const lowComfort = (100 - needs.comfort) / 100;
  const lowLeisure = (100 - needs.leisure) / 100;

  switch (state) {
    case 'SLEEP':
      return Math.pow(lowEnergy, 1.35);
    case 'COOK':
      return Math.pow(lowHunger, 1.25) * 0.95;
    case 'EAT':
      return Math.pow(lowHunger, 1.2) * 0.72;
    case 'BREW_DRINK':
      return Math.min(1, lowComfort * 0.55 + lowHunger * 0.25 + 0.12);
    case 'READ':
      return Math.min(1, lowLeisure * 0.65 + lowComfort * 0.35 + 0.1);
    case 'WATCH_TV':
      return Math.min(1, lowLeisure * 0.72 + lowComfort * 0.28 + 0.06);
    case 'STRETCH':
      return Math.min(1, lowComfort * 0.35 + (1 - lowEnergy) * 0.2 + 0.15);
    case 'WINDOW_GAZE':
      return Math.min(1, lowLeisure * 0.45 + lowComfort * 0.35 + 0.12);
  }
}

function computeWeatherAffinity(
  state: ResidentState,
  weather?: WeatherData,
): number | null {
  if (!weather || weather.isFallback) {
    return null;
  }
  const inclement = weather.isRaining || weather.isSnowing || weather.cloudCover > 65;
  if (inclement) {
    if (state === 'BREW_DRINK' || state === 'READ' || state === 'WINDOW_GAZE') {
      return 0.85;
    }
    if (state === 'WATCH_TV' || state === 'COOK') return 0.65;
    return 0.4;
  }
  if (state === 'STRETCH' || state === 'WINDOW_GAZE') return 0.85;
  if (state === 'READ' || state === 'BREW_DRINK') return 0.65;
  return 0.5;
}

export interface BrainStepInput {
  currentState: ResidentState;
  currentRoomId: string;
  currentAnchorId: string;
  localHour: number;
  sunAltitudeDeg?: number;
  nowMs: number;
  needs: SoftNeeds;
  layout: WorldLayout;
  weather?: WeatherData;
  readingSession: ReadingSession | null;
  tvEpisodeJustEnded: boolean;
  commitmentUntilMs: number;
  cooldowns: Partial<Record<ResidentState, number>>;
  rng: RngSource;
  profile?: ResidentProfile;
}

export interface BrainStepOutput {
  shouldTransition: boolean;
  nextState: ResidentState;
  nextAnchor: AnchorNode;
  nextCommitmentUntilMs: number;
  nextCooldowns: Partial<Record<ResidentState, number>>;
  trace: DecisionTrace | null;
  naturalBreakReason: string | null;
}

export function evaluateNextActivity(input: BrainStepInput): BrainStepOutput {
  const profile = input.profile ?? DEFAULT_COZY_PROFILE;
  const {
    currentState,
    currentRoomId,
    currentAnchorId,
    localHour,
    sunAltitudeDeg,
    nowMs,
    needs,
    layout,
    weather,
    readingSession,
    tvEpisodeJustEnded,
    commitmentUntilMs,
    cooldowns,
    rng,
  } = input;

  const roomById = new Map(layout.rooms.map((r) => [r.id, r]));
  const currentlyOutdoor = roomById.get(currentRoomId)?.isOutdoor === true;

  const commitmentExpired = nowMs >= commitmentUntilMs;
  const readingBreak =
    currentState === 'READ' &&
    readingSession !== null &&
    readingSession.sessionElapsedMinutes >= readingSession.sessionTargetMinutes;
  const tvBreak = currentState === 'WATCH_TV' && tvEpisodeJustEnded;
  const cookBreak = currentState === 'COOK' && commitmentExpired;
  const naturalBreak =
    readingBreak || tvBreak || cookBreak || commitmentExpired;

  const naturalBreakReason = readingBreak
    ? 'Finished a cozy reading block'
    : tvBreak
      ? 'TV episode ended'
      : cookBreak
        ? 'Finished cooking meal'
        : commitmentExpired
          ? 'Activity commitment completed'
          : null;

  const isRainingOrSnowing = Boolean(
    weather && (weather.isRaining || weather.isSnowing),
  );
  const blockOutdoorContext = isOutdoorBlocked({
    weather,
    localHour,
    sunAltitudeDeg,
  });
  const pleasantDaylight = isPleasantDaylight({
    weather,
    localHour,
    sunAltitudeDeg,
  });

  const ruleResult = evaluateContextualRules(RESIDENT_RULES, {
    energy: needs.energy,
    hunger: needs.hunger,
    comfort: needs.comfort,
    leisure: needs.leisure,
    justFinishedCooking: cookBreak,
    isRainingOrSnowing,
    blockOutdoorContext,
    currentlyOutdoor,
    pleasantDaylight,
  });

  const eligibleStates = ALL_STATES.filter(
    (s) =>
      getEligibleAnchorsForState(layout, s, ruleResult.blockOutdoor).length > 0,
  );
  const candidateStates =
    eligibleStates.length > 0 ? eligibleStates : ALL_STATES;

  const criteria: CriterionDef[] = [
    { key: 'circadianFit', weight: profile.criteriaWeights.circadianFit },
    { key: 'needUrgency', weight: profile.criteriaWeights.needUrgency },
    { key: 'weatherAffinity', weight: profile.criteriaWeights.weatherAffinity },
    { key: 'novelty', weight: profile.criteriaWeights.novelty },
    { key: 'rngJitter', weight: profile.criteriaWeights.rngJitter },
  ];

  const candidateInputs: CandidateInput<ResidentState>[] = candidateStates.map(
    (state) => {
      const onCooldown = (cooldowns[state] ?? 0) > nowMs;
      return {
        id: state,
        metrics: {
          circadianFit: multiPeakCircadianScore(
            localHour,
            profile.circadianPeaks[state],
          ),
          needUrgency: computeNeedUrgency(state, needs),
          weatherAffinity: computeWeatherAffinity(state, weather),
          novelty: onCooldown ? 0.12 : 1.0,
          rngJitter: rng.next(),
        },
      };
    },
  );

  const baseRanked = rankCandidates(candidateInputs, criteria, {
    missingPolicy: 'renormalize',
    normalization: 'unit',
  });

  const boosted = baseRanked
    .map((c) => ({
      state: c.id,
      score: c.score + (ruleResult.scoreBonuses[c.id] ?? 0),
    }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.state.localeCompare(b.state);
    });

  const currentEntry =
    boosted.find((b) => b.state === currentState) ?? {
      state: currentState,
      score: 0,
    };

  const topCandidate = boosted[0];
  let challenger = topCandidate;
  if (naturalBreak && topCandidate.state === currentState && boosted.length > 1) {
    const second = boosted[1];
    if (
      !(currentState === 'SLEEP' && needs.energy < 85) &&
      topCandidate.score - second.score < 0.25
    ) {
      challenger = second;
    }
  }

  const overrideTarget = ruleResult.overrideTarget as ResidentState | undefined;
  const isRetreatOverride =
    currentlyOutdoor &&
    ruleResult.blockOutdoor &&
    overrideTarget !== undefined;
  const criticalOverride =
    ruleResult.overridePriority !== undefined &&
    overrideTarget !== undefined &&
    eligibleStates.includes(overrideTarget) &&
    (overrideTarget !== currentState || isRetreatOverride);

  if (criticalOverride && overrideTarget) {
    const found = boosted.find((b) => b.state === overrideTarget);
    if (found) challenger = found;
  }

  // Handle retreat_indoors even if target state equals currentState (e.g. READ outside -> READ inside)
  if (isRetreatOverride && overrideTarget) {
    const indoorAnchor = selectAnchorForActivity({
      layout,
      state: overrideTarget,
      blockOutdoor: true,
      preferOutdoor: false,
      rng,
    });
    const dwell = profile.dwellMinutes[overrideTarget];
    const nextCommitmentUntilMs = nowMs + rng.int(dwell.min, dwell.max) * 60_000;
    const firedRules = ruleResult.traces
      .filter((t) => t.status === 'matched')
      .map((t) => t.ruleId);

    const trace: DecisionTrace = {
      timestampMs: nowMs,
      fromState: currentState,
      toState: overrideTarget,
      reason: 'Retreating indoors due to weather or nightfall',
      topCandidates: boosted.slice(0, 3).map((c) => ({
        state: c.state,
        score: Number(c.score.toFixed(3)),
      })),
      firedRules,
    };

    return {
      shouldTransition: true,
      nextState: overrideTarget,
      nextAnchor: indoorAnchor,
      nextCommitmentUntilMs,
      nextCooldowns: cooldowns,
      trace,
      naturalBreakReason: 'Retreating indoors',
    };
  }

  const hysteresis = evaluateHysteresis<ResidentState>({
    currentState,
    currentScore: currentEntry.score,
    challengerState: challenger.state,
    challengerScore: challenger.score,
    nowMs,
    commitmentUntilMs,
    naturalBreak,
    criticalOverride,
    switchMargin: profile.switchMargin,
    cooldowns,
  });

  const firedRules = ruleResult.traces
    .filter((t) => t.status === 'matched')
    .map((t) => t.ruleId);

  if (!hysteresis.shouldSwitch) {
    const existingAnchor =
      layout.anchors.find((a) => a.id === currentAnchorId) ??
      selectAnchorForActivity({
        layout,
        state: currentState,
        blockOutdoor: ruleResult.blockOutdoor,
        preferOutdoor: pleasantDaylight,
        rng,
      });

    const nextCommitment = naturalBreak
      ? nowMs +
        rng.int(
          profile.dwellMinutes[currentState].min,
          profile.dwellMinutes[currentState].max,
        ) *
          60_000
      : commitmentUntilMs;

    return {
      shouldTransition: false,
      nextState: currentState,
      nextAnchor: existingAnchor,
      nextCommitmentUntilMs: nextCommitment,
      nextCooldowns: cooldowns,
      trace: null,
      naturalBreakReason,
    };
  }

  const nextState = hysteresis.nextState;
  const nextAnchor = selectAnchorForActivity({
    layout,
    state: nextState,
    blockOutdoor: ruleResult.blockOutdoor,
    preferOutdoor: pleasantDaylight,
    rng,
  });

  const dwell = profile.dwellMinutes[nextState];
  const nextCommitmentUntilMs = nowMs + rng.int(dwell.min, dwell.max) * 60_000;

  const cooldownMins = profile.cooldownMinutes[currentState] ?? 45;
  const nextCooldowns: Partial<Record<ResidentState, number>> = {
    ...cooldowns,
    [currentState]: nowMs + cooldownMins * 60_000,
  };

  const reason = naturalBreakReason
    ? `${naturalBreakReason} -> ${hysteresis.reason}`
    : hysteresis.reason;

  const trace: DecisionTrace = {
    timestampMs: nowMs,
    fromState: currentState,
    toState: nextState,
    reason,
    topCandidates: boosted.slice(0, 3).map((c) => ({
      state: c.state,
      score: Number(c.score.toFixed(3)),
    })),
    firedRules,
  };

  return {
    shouldTransition: true,
    nextState,
    nextAnchor,
    nextCommitmentUntilMs,
    nextCooldowns,
    trace,
    naturalBreakReason,
  };
}
