/**
 * Shortest circular distance on a periodic domain (e.g., 24-hour clock).
 */
export function periodicDistance(
  a: number,
  b: number,
  period = 24,
): number {
  if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(period) || period <= 0) {
    throw new Error('periodicDistance requires finite values and a positive period');
  }
  const delta = Math.abs((((a - b) % period) + period) % period);
  return Math.min(delta, period - delta);
}

/**
 * Smooth raised-cosine bell score in [0, 1] wrapping seamlessly across period boundaries.
 */
export function circadianWindowScore(
  hour: number,
  peakHour: number,
  halfWidth: number,
  period = 24,
): number {
  if (!Number.isFinite(halfWidth) || halfWidth <= 0) {
    throw new Error('halfWidth must be positive and finite');
  }
  const dist = periodicDistance(hour, peakHour, period);
  if (dist >= halfWidth) return 0;
  return 0.5 * (1 + Math.cos((Math.PI * dist) / halfWidth));
}

export interface CircadianPeak {
  peakHour: number;
  halfWidth: number;
  weight?: number;
}

/**
 * Evaluates the strongest circadian fit across one or more preferred daily windows.
 */
export function multiPeakCircadianScore(
  hour: number,
  peaks: readonly CircadianPeak[],
  period = 24,
): number {
  let best = 0;
  for (const p of peaks) {
    const raw = circadianWindowScore(hour, p.peakHour, p.halfWidth, period);
    const weighted = raw * (p.weight ?? 1);
    if (weighted > best) {
      best = weighted;
    }
  }
  return Math.max(0, Math.min(1, best));
}
