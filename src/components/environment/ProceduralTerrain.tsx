import React, { useMemo } from 'react';
import * as THREE from 'three';
import {
  distanceToRect,
  sampleTerrainHeight,
  smoothstep,
  type TerrainConfig,
} from '../../engine/world/noise';

export interface TerrainPalette {
  flatColor: string;
  grassColor: string;
  slopeRockColor: string;
  lowShoreColor: string;
  pathColor?: string;
}

interface ProceduralTerrainProps {
  config: TerrainConfig;
  palette: TerrainPalette;
  sizeX?: number;
  sizeZ?: number;
  segmentsX?: number;
  segmentsZ?: number;
  offset?: [number, number, number];
  receiveShadow?: boolean;
  castShadow?: boolean;
  /** Optional footpath polyline points for dark-loam trail tinting */
  footpathPoints?: ReadonlyArray<readonly [number, number]>;
}

function minDistanceToPoints(
  x: number,
  z: number,
  points: ReadonlyArray<readonly [number, number]>,
): number {
  let minD = Infinity;
  for (let i = 0; i < points.length; i++) {
    const d = Math.hypot(x - points[i][0], z - points[i][1]);
    if (d < minD) minD = d;
  }
  return minD;
}

export const ProceduralTerrain: React.FC<ProceduralTerrainProps> = ({
  config,
  palette,
  sizeX = 48,
  sizeZ = 48,
  segmentsX = 72,
  segmentsZ = 72,
  offset = [0, 0, 0],
  receiveShadow = true,
  castShadow = false,
  footpathPoints,
}) => {
  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(sizeX, sizeZ, segmentsX, segmentsZ);
    geo.rotateX(-Math.PI / 2);

    const posAttr = geo.attributes.position as THREE.BufferAttribute;
    const count = posAttr.count;

    for (let i = 0; i < count; i++) {
      const wx = posAttr.getX(i) + offset[0];
      const wz = posAttr.getZ(i) + offset[2];
      let h = sampleTerrainHeight(wx, wz, config);

      // Slightly recess soil directly along footpath if provided
      if (footpathPoints && footpathPoints.length > 0 && distanceToRect(wx, wz, config.flatRect) > 0.15) {
        const pd = minDistanceToPoints(wx, wz, footpathPoints);
        const pathCarve = 1 - smoothstep(0.25, 0.95, pd);
        h -= pathCarve * 0.08;
      }

      posAttr.setY(i, h);
    }

    geo.computeVertexNormals();

    const normAttr = geo.attributes.normal as THREE.BufferAttribute;
    const colors = new Float32Array(count * 3);

    const cFlat = new THREE.Color(palette.flatColor);
    const cGrass = new THREE.Color(palette.grassColor);
    const cRock = new THREE.Color(palette.slopeRockColor);
    const cShore = new THREE.Color(palette.lowShoreColor);
    const cPath = new THREE.Color(palette.pathColor ?? palette.lowShoreColor);
    const tmp = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const wx = posAttr.getX(i) + offset[0];
      const wz = posAttr.getZ(i) + offset[2];
      const y = posAttr.getY(i);
      const ny = normAttr.getY(i);

      // Steepness blend to rock
      const rockT = smoothstep(0.87, 0.62, ny);
      // Waterline / creek-bed low elevation blend
      const shoreT = smoothstep(config.plateauY - 0.75, config.plateauY - 1.55, y);
      // Rich grass / moss transition across gentle slopes
      const grassMix = smoothstep(
        config.plateauY - 0.35,
        config.plateauY + 0.45,
        y,
      );

      tmp.copy(cFlat).lerp(cGrass, grassMix * 0.92);
      tmp.lerp(cRock, rockT);
      tmp.lerp(cShore, shoreT * 0.85);

      if (footpathPoints && footpathPoints.length > 0 && distanceToRect(wx, wz, config.flatRect) > 0.1) {
        const pd = minDistanceToPoints(wx, wz, footpathPoints);
        const pathT = 1 - smoothstep(0.2, 0.9, pd);
        tmp.lerp(cPath, pathT * 0.75);
      }

      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [config, palette, sizeX, sizeZ, segmentsX, segmentsZ, offset, footpathPoints]);

  return (
    <mesh
      geometry={geometry}
      position={offset}
      receiveShadow={receiveShadow}
      castShadow={castShadow}
    >
      <meshStandardMaterial vertexColors roughness={0.94} metalness={0.02} />
    </mesh>
  );
};
