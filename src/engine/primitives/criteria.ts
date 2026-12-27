export type MissingDataPolicy = 'neutral' | 'exclude' | 'renormalize';
export type NormalizationMode = 'pool_minmax' | 'unit';

export interface CriterionDef {
  key: string;
  weight: number;
  direction?: 'higher' | 'lower';
}

export interface CandidateInput<TId extends string = string> {
  id: TId;
  metrics: Record<string, number | null | undefined>;
}

export interface CriterionContribution {
  key: string;
  raw: number | null;
  normalized: number | null;
  weightApplied: number;
  contribution: number;
}

export interface RankedCandidate<TId extends string = string> {
  id: TId;
  score: number;
  contributions: CriterionContribution[];
}

export interface RankOptions {
  missingPolicy?: MissingDataPolicy;
  normalization?: NormalizationMode;
}

function isFiniteMetric(v: number | null | undefined): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

/**
 * Multi-criterion candidate ranker with explicit missing-data policy and contribution provenance.
 */
export function rankCandidates<TId extends string>(
  candidates: readonly CandidateInput<TId>[],
  criteria: readonly CriterionDef[],
  options: RankOptions = {},
): RankedCandidate<TId>[] {
  const missingPolicy = options.missingPolicy ?? 'renormalize';
  const normalization = options.normalization ?? 'pool_minmax';

  if (criteria.length === 0 || candidates.length === 0) {
    return [];
  }

  // Filter out candidates with missing values when policy === 'exclude'
  const activeCandidates =
    missingPolicy === 'exclude'
      ? candidates.filter((c) =>
          criteria.every((crit) => isFiniteMetric(c.metrics[crit.key])),
        )
      : [...candidates];

  if (activeCandidates.length === 0) {
    return [];
  }

  // Precompute min/max per criterion across present values for pool_minmax
  const bounds = new Map<string, { min: number; max: number }>();
  if (normalization === 'pool_minmax') {
    for (const crit of criteria) {
      let min = Infinity;
      let max = -Infinity;
      for (const cand of activeCandidates) {
        const val = cand.metrics[crit.key];
        if (isFiniteMetric(val)) {
          if (val < min) min = val;
          if (val > max) max = val;
        }
      }
      bounds.set(crit.key, { min, max });
    }
  }

  const ranked: RankedCandidate<TId>[] = activeCandidates.map((cand) => {
    const contributions: CriterionContribution[] = [];
    let weightedSum = 0;
    let weightDenom = 0;

    for (const crit of criteria) {
      const rawVal = cand.metrics[crit.key];
      const present = isFiniteMetric(rawVal);

      if (!present) {
        if (missingPolicy === 'neutral') {
          const neutralNorm = 0.5;
          const contrib = neutralNorm * crit.weight;
          weightedSum += contrib;
          weightDenom += crit.weight;
          contributions.push({
            key: crit.key,
            raw: null,
            normalized: neutralNorm,
            weightApplied: crit.weight,
            contribution: contrib,
          });
        } else {
          // 'renormalize': omit missing criterion from numerator & denominator
          contributions.push({
            key: crit.key,
            raw: null,
            normalized: null,
            weightApplied: 0,
            contribution: 0,
          });
        }
        continue;
      }

      let norm: number;
      if (normalization === 'unit') {
        norm = Math.max(0, Math.min(1, rawVal));
      } else {
        const b = bounds.get(crit.key)!;
        norm = b.max === b.min ? 0.5 : (rawVal - b.min) / (b.max - b.min);
      }

      if (crit.direction === 'lower') {
        norm = 1 - norm;
      }

      const contrib = norm * crit.weight;
      weightedSum += contrib;
      weightDenom += crit.weight;

      contributions.push({
        key: crit.key,
        raw: rawVal,
        normalized: norm,
        weightApplied: crit.weight,
        contribution: contrib,
      });
    }

    const totalScore = weightDenom > 0 ? weightedSum / weightDenom : 0;
    return {
      id: cand.id,
      score: totalScore,
      contributions,
    };
  });

  ranked.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.id.localeCompare(b.id);
  });

  return ranked;
}
