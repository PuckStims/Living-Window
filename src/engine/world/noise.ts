export interface FlatRect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface TerrainConfig {
  seed: number;
  flatRect: FlatRect;
  plateauY: number;
  falloffRadius: number;
  amplitude: number;
  frequency: number;
  octaves?: number;
  /** Elliptical island/promontory falloff on all sides into the sea */
  peninsulaDrop?: {
    centerX: number;
    centerZ: number;
    radiusX: number;
    radiusZ: number;
    dropDepth: number;
    seawardBiasX?: number;
    seawardBiasZ?: number;
  };
  /** Woodland creek depression curve */
  streamCenter?: {
    x: number;
    z: number;
    radius: number;
    depth: number;
  };
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function hash2D(ix: number, iz: number, seed: number): number {
  let h =
    (Math.imul(ix, 374761393) +
      Math.imul(iz, 668265263) +
      Math.imul(seed, 1442695041)) |
    0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function valueNoise2D(x: number, z: number, seed: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;

  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);

  const a = hash2D(ix, iz, seed);
  const b = hash2D(ix + 1, iz, seed);
  const c = hash2D(ix, iz + 1, seed);
  const d = hash2D(ix + 1, iz + 1, seed);

  const ab = a + (b - a) * ux;
  const cd = c + (d - c) * ux;
  return ab + (cd - ab) * uz;
}

export function fbm2D(
  x: number,
  z: number,
  seed: number,
  octaves = 4,
): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;

  for (let i = 0; i < octaves; i++) {
    sum += (valueNoise2D(x * freq, z * freq, seed + i * 101) * 2 - 1) * amp;
    norm += amp;
    freq *= 2.02;
    amp *= 0.5;
  }

  return norm > 0 ? sum / norm : 0;
}

export function distanceToRect(x: number, z: number, rect: FlatRect): number {
  const dx = Math.max(rect.minX - x, 0, x - rect.maxX);
  const dz = Math.max(rect.minZ - z, 0, z - rect.maxZ);
  return Math.hypot(dx, dz);
}

/**
 * Evaluates deterministic terrain elevation with an exact flat plateau under `flatRect`.
 */
export function sampleTerrainHeight(
  x: number,
  z: number,
  config: TerrainConfig,
): number {
  const dist = distanceToRect(x, z, config.flatRect);
  if (dist <= 0) {
    return config.plateauY;
  }

  const blend = smoothstep(0, config.falloffRadius, dist);
  const noiseVal = fbm2D(
    x * config.frequency,
    z * config.frequency,
    config.seed,
    config.octaves ?? 4,
  );

  let y = config.plateauY + blend * noiseVal * config.amplitude;

  if (config.peninsulaDrop) {
    const p = config.peninsulaDrop;
    // Organic noisy radial/elliptical distance so headland tapers naturally on ALL sides
    const coastWobble =
      fbm2D(x * 0.095, z * 0.095, config.seed + 503, 3) * 0.22;
    const nx = (x - p.centerX) / p.radiusX;
    const nz = (z - p.centerZ) / p.radiusZ;
    const radial = Math.hypot(nx, nz) + coastWobble;

    // Steeper drop toward seaward side (-Z, +X), gentler terraced slope inland (-X, +Z)
    const seaward =
      Math.max(0, -z * (p.seawardBiasZ ?? 0.06)) +
      Math.max(0, x * (p.seawardBiasX ?? 0.04));

    const dropT = smoothstep(0.62, 1.15, radial + seaward * 0.16);
    y -= dropT * p.dropDepth * blend;

    // Gentle sunlit olive-hillside rise immediately inland left (-X) before tapering to sea
    const inlandHill = Math.exp(
      -(Math.pow((x + 8.6) / 3.8, 2) + Math.pow((z - 1.2) / 4.2, 2)),
    );
    y += inlandHill * 0.95 * blend * (1 - dropT);
  }

  if (config.streamCenter) {
    const s = config.streamCenter;
    const meanderX = s.x + Math.sin(z * 0.36) * 1.15;
    const sd = Math.hypot(x - meanderX, (z - s.z) * 0.36);
    const carve = 1 - smoothstep(0.25, s.radius, sd);
    y -= carve * s.depth * blend;
  }

  return y;
}
