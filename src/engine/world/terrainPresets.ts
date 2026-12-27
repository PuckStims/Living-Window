import type { TerrainConfig } from './noise';

export const CORFU_TERRAIN_CONFIG: TerrainConfig = {
  seed: 396243,
  flatRect: { minX: -5.85, maxX: 5.75, minZ: -3.75, maxZ: 3.45 },
  plateauY: -0.52,
  falloffRadius: 3.2,
  amplitude: 0.64,
  frequency: 0.14,
  octaves: 4,
  peninsulaDrop: {
    centerX: -1.4,
    centerZ: 0.6,
    radiusX: 11.4,
    radiusZ: 8.8,
    dropDepth: 2.65,
    seawardBiasX: 0.055,
    seawardBiasZ: 0.075,
  },
};

export const HEKATE_TERRAIN_CONFIG: TerrainConfig = {
  seed: 478021,
  flatRect: { minX: -5.85, maxX: 5.75, minZ: -3.75, maxZ: 3.45 },
  plateauY: -0.54,
  falloffRadius: 3.4,
  amplitude: 0.78,
  frequency: 0.12,
  octaves: 4,
  streamCenter: {
    x: 8.6,
    z: -2.0,
    radius: 3.3,
    depth: 0.96,
  },
};
