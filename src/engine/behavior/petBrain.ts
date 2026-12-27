import type { RngSource } from '../core/rng';
import {
  rankCandidates,
  type CandidateInput,
  type CriterionDef,
} from '../primitives/criteria';
import { evaluateHysteresis } from '../primitives/hysteresis';
import { multiPeakCircadianScore, type CircadianPeak } from '../primitives/periodic';
import {
  evaluateContextualRules,
  type ContextualRule,
} from '../primitives/rules';
import type {
  PetNeeds,
  PetState,
  ResidentState,
  WeatherData,
} from '../types';
import type { AffordanceTag, AnchorNode, WorldLayout } from '../world/layout';
import {
  isOutdoorBlocked,
  isPleasantDaylight,
  type DecisionTrace,
} from './brain';

const ALL_PET_STATES: readonly PetState[] = [
  'NAP_HEARTH',
  'NAP_SUNBEAM',
  'KITCHEN_SUPERVISE',
  'FOLLOW_RESIDENT',
  'WINDOW_WATCH',
  'GROOM_STRETCH',
];

const PET_DWELL_MINUTES: Record<PetState, { min: number; max: number }> = {
  NAP_HEARTH: { min: 35, max: 75 },
  NAP_SUNBEAM: { min: 28, max: 60 },
  KITCHEN_SUPERVISE: { min: 15, max: 32 },
  FOLLOW_RESIDENT: { min: 20, max: 45 },
  WINDOW_WATCH: { min: 16, max: 35 },
  GROOM_STRETCH: { min: 10, max: 20 },
};

const PET_COOLDOWN_MINUTES: Record<PetState, number> = {
  NAP_HEARTH: 45,
  NAP_SUNBEAM: 45,
  KITCHEN_SUPERVISE: 35,
  FOLLOW_RESIDENT: 30,
  WINDOW_WATCH: 35,
  GROOM_STRETCH: 50,
};

const PET_CIRCADIAN_PEAKS: Record<PetState, readonly CircadianPeak[]> = {
  NAP_HEARTH: [
    { peakHour: 2.0, halfWidth: 5.5, weight: 0.95 },
    { peakHour: 20.5, halfWidth: 3.5, weight: 0.88 },
  ],
  NAP_SUNBEAM: [{ peakHour: 13.5, halfWidth: 3.5, weight: 0.95 }],
  KITCHEN_SUPERVISE: [
    { peakHour: 8.2, halfWidth: 1.5, weight: 0.82 },
    { peakHour: 12.6, halfWidth: 1.5, weight: 0.85 },
    { peakHour: 18.2, halfWidth: 1.6, weight: 0.9 },
  ],
  FOLLOW_RESIDENT: [
    { peakHour: 10.5, halfWidth: 3.0, weight: 0.72 },
    { peakHour: 19.5, halfWidth: 3.0, weight: 0.78 },
  ],
  WINDOW_WATCH: [
    { peakHour: 9.5, halfWidth: 2.5, weight: 0.82 },
    { peakHour: 16.8, halfWidth: 2.2, weight: 0.86 },
  ],
  GROOM_STRETCH: [
    { peakHour: 7.5, halfWidth: 2.0, weight: 0.78 },
    { peakHour: 15.2, halfWidth: 2.0, weight: 0.74 },
  ],
};

export const PET_RULES: readonly ContextualRule[] = [
  {
    id: 'pet_outdoor_guardrail',
    description:
      'Keep Sophia indoors during rain, snow, cold (<52°F), or night hours',
    guards: [{ field: 'blockOutdoorContext', op: 'truthy' }],
    blockOutdoor: true,
  },
  {
    id: 'pet_retreat_indoors',
    description: 'Head back inside when outdoor weather turns inclement, cold, or dark',
    guards: [
      { field: 'currentlyOutdoor', op: 'eq', operand: true },
      { field: 'blockOutdoorContext', op: 'truthy' },
    ],
    targetStates: ['NAP_HEARTH', 'WINDOW_WATCH'],
    scoreBonus: 0.95,
    overridePriority: 110,
  },
  {
    id: 'kitchen_supervise_trigger',
    description: 'Trot into the kitchen when Elliot is cooking or eating',
    guards: [{ field: 'elliotInKitchenMeal', op: 'eq', operand: true }],
    targetStates: ['KITCHEN_SUPERVISE'],
    scoreBonus: 0.95,
    overridePriority: 95,
  },
  {
    id: 'cat_nap_override',
    description: 'Low feline energy (<25) favors a cozy nap by hearth or sunbeam',
    guards: [{ field: 'energy', op: 'lt', operand: 25 }],
    targetStates: ['NAP_HEARTH', 'NAP_SUNBEAM'],
    scoreBonus: 0.85,
    overridePriority: 85,
  },
  {
    id: 'follow_elliot',
    description: 'Follow Elliot when he settles into another room',
    guards: [{ field: 'shouldFollowElliot', op: 'eq', operand: true }],
    targetStates: ['FOLLOW_RESIDENT'],
    scoreBonus: 0.42,
  },
];

function getPetEligibleAnchors(
  layout: WorldLayout,
  state: PetState,
  residentAnchorId: string,
  blockOutdoor: boolean,
): AnchorNode[] {
  const roomById = new Map(layout.rooms.map((r) => [r.id, r]));
  const isAllowed = (a: AnchorNode) =>
    !(blockOutdoor && roomById.get(a.roomId)?.isOutdoor);

  const byTag = (tags: AffordanceTag[]) =>
    layout.anchors.filter(
      (a) => isAllowed(a) && tags.some((t) => a.affordances.includes(t)),
    );

  let pool: AnchorNode[] = [];
  switch (state) {
    case 'KITCHEN_SUPERVISE':
      pool = byTag(['cook', 'brew', 'eat']);
      break;
    case 'FOLLOW_RESIDENT': {
      const resAnchor = layout.anchors.find((a) => a.id === residentAnchorId);
      if (resAnchor && isAllowed(resAnchor)) {
        pool = [resAnchor];
      } else {
        pool = byTag(['read', 'watch_tv']);
      }
      break;
    }
    case 'NAP_SUNBEAM':
      pool = byTag(['outdoor', 'window', 'read']);
      break;
    case 'WINDOW_WATCH':
      pool = byTag(['window', 'outdoor']);
      break;
    case 'NAP_HEARTH':
      pool = byTag(['read', 'watch_tv', 'sleep']);
      break;
    case 'GROOM_STRETCH':
      pool = byTag(['stretch', 'read', 'watch_tv']);
      break;
  }

  if (pool.length === 0) {
    pool = layout.anchors.filter(isAllowed);
  }
  return pool.length > 0 ? pool : [layout.anchors[0]];
}

export function computeSafePetOffset(
  anchor: AnchorNode,
  layout: WorldLayout,
  rng: RngSource,
): [number, number] {
  const room = layout.rooms.find((r) => r.id === anchor.roomId);
  const angle = rng.next() * Math.PI * 2;
  const dist = 0.78 + rng.next() * 0.26;
  let ox = Math.cos(angle) * dist;
  let oz = Math.sin(angle) * dist;

  if (room) {
    const margin = 0.42;
    const targetX = anchor.position[0] + ox;
    const targetZ = anchor.position[2] + oz;
    const clampedX = Math.max(
      room.bounds.min[0] + margin,
      Math.min(room.bounds.max[0] - margin, targetX),
    );
    const clampedZ = Math.max(
      room.bounds.min[1] + margin,
      Math.min(room.bounds.max[1] - margin, targetZ),
    );
    ox = clampedX - anchor.position[0];
    oz = clampedZ - anchor.position[2];
  }

  return [Number(ox.toFixed(2)), Number(oz.toFixed(2))];
}

export function pickPetFlavorLine(params: {
  state: PetState;
  roomName: string;
  isOutdoor: boolean;
  residentState: ResidentState;
  rng: RngSource;
}): string {
  const { state, roomName, isOutdoor, residentState, rng } = params;
  switch (state) {
    case 'KITCHEN_SUPERVISE':
      return residentState === 'COOK'
        ? rng.pick([
            `Supervising dinner prep in ${roomName}`,
            `Sitting hopefully near the stove in ${roomName}`,
          ])
        : `Keeping watch over mealtime in ${roomName}`;
    case 'NAP_HEARTH':
      return rng.pick([
        `Curled up in a warm loaf in ${roomName}`,
        `Napping softly in ${roomName}`,
      ]);
    case 'NAP_SUNBEAM':
      return isOutdoor
        ? `Sunbathing on ${roomName}`
        : `Basking in a sunbeam in ${roomName}`;
    case 'FOLLOW_RESIDENT':
      return `Keeping Elliot company in ${roomName}`;
    case 'WINDOW_WATCH':
      return isOutdoor
        ? `Watching the breeze and birds from ${roomName}`
        : `Chattering softly at birds from ${roomName}`;
    case 'GROOM_STRETCH':
      return `Stretching & grooming paws in ${roomName}`;
  }
}

function computePetNeedUrgency(state: PetState, needs: PetNeeds): number {
  const lowEnergy = (100 - needs.energy) / 100;
  const lowHunger = (100 - needs.hunger) / 100;
  const lowCuriosity = (100 - needs.curiosity) / 100;
  const lowCoziness = (100 - needs.coziness) / 100;

  switch (state) {
    case 'NAP_HEARTH':
      return Math.min(1, Math.pow(lowEnergy, 1.2) * 0.85 + lowCoziness * 0.25);
    case 'NAP_SUNBEAM':
      return Math.min(1, Math.pow(lowEnergy, 1.2) * 0.8 + lowCoziness * 0.3);
    case 'KITCHEN_SUPERVISE':
      return Math.min(1, Math.pow(lowHunger, 1.15) * 0.9 + 0.1);
    case 'WINDOW_WATCH':
      return Math.min(1, lowCuriosity * 0.8 + 0.12);
    case 'FOLLOW_RESIDENT':
      return Math.min(1, lowCoziness * 0.55 + lowCuriosity * 0.35 + 0.1);
    case 'GROOM_STRETCH':
      return Math.min(1, lowCoziness * 0.45 + 0.16);
  }
}

export interface PetBrainInput {
  currentState: PetState;
  currentRoomId: string;
  currentAnchorId: string;
  currentOffset: [number, number];
  localHour: number;
  sunAltitudeDeg?: number;
  nowMs: number;
  needs: PetNeeds;
  layout: WorldLayout;
  weather?: WeatherData;
  residentState: ResidentState;
  residentRoomId: string;
  residentAnchorId: string;
  residentRoomChanged: boolean;
  commitmentUntilMs: number;
  cooldowns: Partial<Record<PetState, number>>;
  rng: RngSource;
}

export interface PetBrainOutput {
  shouldTransition: boolean;
  nextState: PetState;
  nextAnchor: AnchorNode;
  nextOffset: [number, number];
  nextCommitmentUntilMs: number;
  nextCooldowns: Partial<Record<PetState, number>>;
  trace: DecisionTrace<PetState> | null;
}

export function evaluateNextPetActivity(input: PetBrainInput): PetBrainOutput {
  const {
    currentState,
    currentRoomId,
    currentAnchorId,
    currentOffset,
    localHour,
    sunAltitudeDeg,
    nowMs,
    needs,
    layout,
    weather,
    residentState,
    residentAnchorId,
    residentRoomChanged,
    commitmentUntilMs,
    cooldowns,
    rng,
  } = input;

  const roomById = new Map(layout.rooms.map((r) => [r.id, r]));
  const currentlyOutdoor = roomById.get(currentRoomId)?.isOutdoor === true;
  const naturalBreak = nowMs >= commitmentUntilMs;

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

  const elliotInKitchenMeal =
    residentState === 'COOK' || residentState === 'EAT';
  const shouldFollowElliot =
    residentRoomChanged ||
    (residentState === 'READ' && currentRoomId !== input.residentRoomId);

  const ruleResult = evaluateContextualRules(PET_RULES, {
    energy: needs.energy,
    hunger: needs.hunger,
    blockOutdoorContext,
    currentlyOutdoor,
    elliotInKitchenMeal,
    shouldFollowElliot,
  });

  const criteria: CriterionDef[] = [
    { key: 'circadianFit', weight: 0.32 },
    { key: 'needUrgency', weight: 0.42 },
    { key: 'weatherAffinity', weight: 0.1 },
    { key: 'novelty', weight: 0.1 },
    { key: 'rngJitter', weight: 0.06 },
  ];

  const candidateInputs: CandidateInput<PetState>[] = ALL_PET_STATES.map(
    (state) => {
      const onCooldown = (cooldowns[state] ?? 0) > nowMs;
      let weatherAff: number | null = null;
      if (weather && !weather.isFallback) {
        if (state === 'NAP_SUNBEAM') {
          weatherAff = pleasantDaylight ? 0.92 : 0.25;
        } else if (state === 'NAP_HEARTH') {
          weatherAff = blockOutdoorContext ? 0.88 : 0.45;
        } else {
          weatherAff = 0.55;
        }
      }

      return {
        id: state,
        metrics: {
          circadianFit: multiPeakCircadianScore(
            localHour,
            PET_CIRCADIAN_PEAKS[state],
          ),
          needUrgency: computePetNeedUrgency(state, needs),
          weatherAffinity: weatherAff,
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

  let challenger = boosted[0];
  if (naturalBreak && challenger.state === currentState && boosted.length > 1) {
    challenger = boosted[1];
  }

  const overrideTarget = ruleResult.overrideTarget as PetState | undefined;
  const isRetreatOverride =
    currentlyOutdoor && ruleResult.blockOutdoor && overrideTarget !== undefined;
  const criticalOverride =
    ruleResult.overridePriority !== undefined &&
    overrideTarget !== undefined &&
    (overrideTarget !== currentState || isRetreatOverride);

  if (criticalOverride && overrideTarget) {
    const found = boosted.find((b) => b.state === overrideTarget);
    if (found) challenger = found;
  }

  const firedRules = ruleResult.traces
    .filter((t) => t.status === 'matched')
    .map((t) => t.ruleId);

  if (isRetreatOverride && overrideTarget) {
    const anchors = getPetEligibleAnchors(
      layout,
      overrideTarget,
      residentAnchorId,
      true,
    );
    const nextAnchor = rng.pick(anchors);
    const nextOffset = computeSafePetOffset(nextAnchor, layout, rng);
    const dwell = PET_DWELL_MINUTES[overrideTarget];
    const nextCommitmentUntilMs = nowMs + rng.int(dwell.min, dwell.max) * 60_000;

    return {
      shouldTransition: true,
      nextState: overrideTarget,
      nextAnchor,
      nextOffset,
      nextCommitmentUntilMs,
      nextCooldowns: cooldowns,
      trace: {
        timestampMs: nowMs,
        fromState: currentState,
        toState: overrideTarget,
        reason: 'Sophia retreated indoors from weather or nightfall',
        topCandidates: boosted.slice(0, 3).map((c) => ({
          state: c.state,
          score: Number(c.score.toFixed(3)),
        })),
        firedRules,
      },
    };
  }

  const hysteresis = evaluateHysteresis<PetState>({
    currentState,
    currentScore: currentEntry.score,
    challengerState: challenger.state,
    challengerScore: challenger.score,
    nowMs,
    commitmentUntilMs,
    naturalBreak,
    criticalOverride,
    switchMargin: 0.14,
    cooldowns,
  });

  if (!hysteresis.shouldSwitch) {
    const existingAnchor =
      layout.anchors.find((a) => a.id === currentAnchorId) ?? layout.anchors[0];
    const nextCommitment = naturalBreak
      ? nowMs +
        rng.int(
          PET_DWELL_MINUTES[currentState].min,
          PET_DWELL_MINUTES[currentState].max,
        ) *
          60_000
      : commitmentUntilMs;

    return {
      shouldTransition: false,
      nextState: currentState,
      nextAnchor: existingAnchor,
      nextOffset: currentOffset,
      nextCommitmentUntilMs: nextCommitment,
      nextCooldowns: cooldowns,
      trace: null,
    };
  }

  const nextState = hysteresis.nextState;
  const eligible = getPetEligibleAnchors(
    layout,
    nextState,
    residentAnchorId,
    ruleResult.blockOutdoor,
  );
  // Prefer outdoor anchor on NAP_SUNBEAM / WINDOW_WATCH during pleasant daylight
  let chosenAnchor: AnchorNode;
  if (
    pleasantDaylight &&
    (nextState === 'NAP_SUNBEAM' || nextState === 'WINDOW_WATCH')
  ) {
    const outdoorPool = eligible.filter(
      (a) => roomById.get(a.roomId)?.isOutdoor === true,
    );
    chosenAnchor =
      outdoorPool.length > 0 ? rng.pick(outdoorPool) : rng.pick(eligible);
  } else {
    chosenAnchor = rng.pick(eligible);
  }

  const nextOffset = computeSafePetOffset(chosenAnchor, layout, rng);
  const dwell = PET_DWELL_MINUTES[nextState];
  const nextCommitmentUntilMs = nowMs + rng.int(dwell.min, dwell.max) * 60_000;
  const nextCooldowns: Partial<Record<PetState, number>> = {
    ...cooldowns,
    [currentState]: nowMs + PET_COOLDOWN_MINUTES[currentState] * 60_000,
  };

  return {
    shouldTransition: true,
    nextState,
    nextAnchor: chosenAnchor,
    nextOffset,
    nextCommitmentUntilMs,
    nextCooldowns,
    trace: {
      timestampMs: nowMs,
      fromState: currentState,
      toState: nextState,
      reason: naturalBreak
        ? `Natural cat break -> ${hysteresis.reason}`
        : hysteresis.reason,
      topCandidates: boosted.slice(0, 3).map((c) => ({
        state: c.state,
        score: Number(c.score.toFixed(3)),
      })),
      firedRules,
    },
  };
}
