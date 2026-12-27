import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CORFU_TERRAIN_CONFIG } from '../../engine/world/terrainPresets';
import { AnimatedWater } from '../../components/environment/AnimatedWater';
import {
  InstancedCypressTrees,
  InstancedOliveTrees,
  InstancedScrubAndRocks,
} from '../../components/environment/InstancedFoliage';
import {
  ProceduralTerrain,
  type TerrainPalette,
} from '../../components/environment/ProceduralTerrain';
import { FlickeringFlame } from '../../components/fx/FlickeringFlame';
import { TvScreenGlow } from '../../components/fx/TvScreenGlow';
import type { SkinSceneProps } from '../types';

const TERRACOTTA_TONES = ['#c77452', '#bd6b49', '#cf7d5b', '#c2704e'];

const CORFU_TERRAIN_PALETTE: TerrainPalette = {
  flatColor: '#8d9e54',
  grassColor: '#768f44',
  slopeRockColor: '#d9c8a9',
  lowShoreColor: '#e4d5b7',
  pathColor: '#cbbba0',
};

function WallSconce({
  position,
  rotationY = 0,
  on,
}: {
  position: [number, number, number];
  rotationY?: number;
  on: boolean;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh castShadow>
        <cylinderGeometry args={[0.09, 0.09, 0.04, 12]} />
        <meshStandardMaterial color="#b98b4a" roughness={0.35} metalness={0.6} />
      </mesh>
      <mesh position={[0, 0.07, 0.1]}>
        <cylinderGeometry args={[0.07, 0.11, 0.18, 12]} />
        <meshStandardMaterial
          color={on ? '#ffe5b4' : '#e8dfd5'}
          emissive={on ? '#ff9d3b' : '#000000'}
          emissiveIntensity={on ? 1.4 : 0}
          roughness={0.4}
        />
      </mesh>
      {on && (
        <pointLight
          position={[0, 0.05, 0.28]}
          color="#ffaa4c"
          intensity={2.1}
          distance={6.2}
          decay={1.8}
        />
      )}
    </group>
  );
}

function OliveOrLemonTree({
  position,
  withLemons = false,
}: {
  position: [number, number, number];
  withLemons?: boolean;
}) {
  const leafClusters: Array<{ pos: [number, number, number]; r: number; col: string }> = [
    { pos: [0, 1.38, 0], r: 0.34, col: withLemons ? '#4c7c44' : '#7d926b' },
    { pos: [-0.22, 1.24, 0.12], r: 0.27, col: withLemons ? '#416c3a' : '#6f845e' },
    { pos: [0.24, 1.28, -0.08], r: 0.26, col: withLemons ? '#568a4d' : '#8aa078' },
    { pos: [0.06, 1.54, 0.14], r: 0.24, col: withLemons ? '#598d50' : '#8fa67c' },
    { pos: [-0.1, 1.42, -0.2], r: 0.25, col: withLemons ? '#46743f' : '#768b64' },
  ];

  const lemons: Array<[number, number, number]> = [
    [-0.18, 1.28, 0.28],
    [0.24, 1.34, 0.12],
    [0.02, 1.52, -0.14],
    [-0.12, 1.48, 0.2],
  ];

  return (
    <group position={position}>
      <mesh castShadow receiveShadow position={[0, 0.28, 0]}>
        <cylinderGeometry args={[0.26, 0.18, 0.56, 14]} />
        <meshStandardMaterial color="#b86343" roughness={0.82} />
      </mesh>
      <mesh castShadow position={[0, 0.56, 0]}>
        <torusGeometry args={[0.25, 0.035, 8, 16]} />
        <meshStandardMaterial color="#c46d4c" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.53, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.23, 14]} />
        <meshStandardMaterial color="#4e3b2e" roughness={0.95} />
      </mesh>
      <mesh castShadow position={[-0.03, 0.85, 0]} rotation={[0.05, 0, 0.1]}>
        <cylinderGeometry args={[0.045, 0.07, 0.68, 8]} />
        <meshStandardMaterial color="#6e5742" roughness={0.9} />
      </mesh>
      <mesh castShadow position={[0.09, 1.08, -0.04]} rotation={[0, 0, -0.45]}>
        <cylinderGeometry args={[0.025, 0.04, 0.36, 7]} />
        <meshStandardMaterial color="#6e5742" roughness={0.9} />
      </mesh>
      {leafClusters.map((c, idx) => (
        <mesh key={idx} castShadow position={c.pos}>
          <dodecahedronGeometry args={[c.r, 1]} />
          <meshStandardMaterial color={c.col} roughness={0.85} />
        </mesh>
      ))}
      {withLemons &&
        lemons.map(([lx, ly, lz], i) => (
          <mesh key={`lemon-${i}`} castShadow position={[lx, ly, lz]}>
            <sphereGeometry args={[0.048, 8, 8]} />
            <meshStandardMaterial color="#f5d142" roughness={0.55} />
          </mesh>
        ))}
    </group>
  );
}

function BougainvilleaPergolaVines() {
  const blossoms: Array<[number, number, number, number, string]> = [
    [2.7, 2.95, -2.5, 0.24, '#d82678'],
    [3.2, 3.05, -2.2, 0.26, '#ea4190'],
    [3.8, 3.02, -1.8, 0.25, '#d11f72'],
    [4.4, 2.98, -1.4, 0.24, '#ec4d98'],
    [4.9, 2.95, -0.9, 0.25, '#d82678'],
    [5.2, 2.6, -0.4, 0.22, '#e83c8d'],
    [5.25, 2.15, -0.2, 0.2, '#d82678'],
    [3.5, 2.98, 0.5, 0.24, '#e33586'],
    [4.2, 3.02, 0.8, 0.25, '#d82678'],
    [4.8, 2.96, 1.3, 0.23, '#ea4190'],
    [5.2, 2.45, 1.9, 0.2, '#c91b6b'],
  ];
  const leaves: Array<[number, number, number, number]> = [
    [2.9, 2.98, -2.4, 0.22],
    [3.6, 3.02, -2.0, 0.23],
    [4.3, 2.98, -1.5, 0.22],
    [4.9, 2.92, -0.7, 0.22],
    [3.8, 3.0, 0.6, 0.21],
    [4.6, 2.95, 1.1, 0.21],
    [5.15, 2.35, 1.85, 0.18],
  ];

  return (
    <group>
      {leaves.map(([x, y, z, r], i) => (
        <mesh key={`p-leaf-${i}`} castShadow position={[x, y, z]}>
          <dodecahedronGeometry args={[r, 0]} />
          <meshStandardMaterial color="#31683a" roughness={0.85} />
        </mesh>
      ))}
      {blossoms.map(([x, y, z, r, col], i) => (
        <mesh key={`p-blossom-${i}`} castShadow position={[x, y, z]}>
          <dodecahedronGeometry args={[r, 0]} />
          <meshStandardMaterial color={col} roughness={0.68} />
        </mesh>
      ))}
    </group>
  );
}

function DriftingSailboat({
  centerX,
  centerZ,
  radiusX,
  radiusZ,
  speed,
  phaseOffset,
  ecoMode,
}: {
  centerX: number;
  centerZ: number;
  radiusX: number;
  radiusZ: number;
  speed: number;
  phaseOffset: number;
  ecoMode: boolean;
}) {
  const boatRef = useRef<THREE.Group>(null);
  const lastStepRef = useRef(0);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (ecoMode && t - lastStepRef.current < 0.12) return;
    lastStepRef.current = t;

    const boat = boatRef.current;
    if (!boat) return;
    const angle = t * speed + phaseOffset;
    const x = centerX + Math.cos(angle) * radiusX;
    const z = centerZ + Math.sin(angle) * radiusZ;
    const dx = -Math.sin(angle) * radiusX;
    const dz = Math.cos(angle) * radiusZ;

    boat.position.set(x, -2.08 + Math.sin(t * 1.4 + phaseOffset) * 0.03, z);
    boat.rotation.y = Math.atan2(dx, dz);
    boat.rotation.z = Math.sin(t * 1.2 + phaseOffset) * 0.04;
  });

  return (
    <group ref={boatRef} position={[centerX + radiusX, -2.08, centerZ]}>
      {/* Hull */}
      <mesh position={[0, 0.08, 0]}>
        <boxGeometry args={[0.42, 0.16, 1.05]} />
        <meshStandardMaterial color="#f5f0e6" roughness={0.6} />
      </mesh>
      {/* Mast */}
      <mesh position={[0, 0.65, 0.05]}>
        <cylinderGeometry args={[0.02, 0.025, 1.15, 6]} />
        <meshStandardMaterial color="#6e4b30" roughness={0.85} />
      </mesh>
      {/* Mainsail */}
      <mesh position={[0.04, 0.72, -0.1]} rotation={[0, Math.PI / 2, 0]}>
        <coneGeometry args={[0.38, 0.95, 3]} />
        <meshStandardMaterial color="#fcfaf5" roughness={0.75} />
      </mesh>
    </group>
  );
}

function DistantIonianIslands({ nightFactor }: { nightFactor: number }) {
  const ridgeColor = nightFactor > 0.5 ? '#182438' : '#58788a';
  const farColor = nightFactor > 0.5 ? '#141e30' : '#6c8b9c';

  const islands: Array<{
    pos: [number, number, number];
    scale: [number, number, number];
    rotY: number;
    far?: boolean;
  }> = [
    { pos: [-26, -2.2, -34], scale: [14, 4.8, 9], rotY: 0.2 },
    { pos: [-16, -2.2, -38], scale: [10, 3.6, 8], rotY: -0.3, far: true },
    { pos: [6, -2.2, -44], scale: [18, 5.2, 11], rotY: 0.15, far: true },
    { pos: [24, -2.2, -36], scale: [15, 4.4, 9], rotY: -0.4 },
    { pos: [36, -2.2, -22], scale: [13, 3.8, 10], rotY: 0.5, far: true },
    { pos: [34, -2.2, 4], scale: [12, 3.2, 11], rotY: -0.2, far: true },
  ];

  return (
    <group>
      {islands.map((isl, idx) => (
        <mesh
          key={idx}
          position={isl.pos}
          scale={isl.scale}
          rotation={[0, isl.rotY, 0]}
          castShadow={false}
        >
          <dodecahedronGeometry args={[1, 1]} />
          <meshStandardMaterial
            color={isl.far ? farColor : ridgeColor}
            roughness={0.94}
          />
        </mesh>
      ))}
    </group>
  );
}

export const CorfuVillaScene: React.FC<SkinSceneProps> = ({
  lampsOn,
  nightFactor,
  residentState,
  ecoMode = false,
}) => {
  const tiles = useMemo(() => {
    const items: Array<{ x: number; z: number; color: string }> = [];
    for (let ix = -5; ix <= 1; ix++) {
      for (let iz = -3; iz <= 2; iz++) {
        const color =
          TERRACOTTA_TONES[Math.abs(ix * 3 + iz * 5) % TERRACOTTA_TONES.length];
        items.push({ x: ix + 0.3, z: iz + 0.35, color });
      }
    }
    return items;
  }, []);

  const tvActive = residentState === 'WATCH_TV';

  const flagstoneSteps: Array<[number, number, number]> = [
    [-6.35, -0.48, -0.4],
    [-7.1, -0.46, -0.1],
    [-7.85, -0.42, 0.35],
    [-8.6, -0.35, 0.95],
    [-9.35, -0.26, 1.65],
  ];

  return (
    <group>
      {/* Sculpted Limestone Coastal Headland Terrain (organic falloff on all sides) */}
      <ProceduralTerrain
        config={CORFU_TERRAIN_CONFIG}
        palette={CORFU_TERRAIN_PALETTE}
        sizeX={48}
        sizeZ={44}
        segmentsX={76}
        segmentsZ={76}
        offset={[-1.5, 0, -0.5]}
      />

      {/* Deterministic Italian Cypresses, Gnarled Olive Trees, Coastal Scrub & Waterline Boulders */}
      <InstancedCypressTrees terrain={CORFU_TERRAIN_CONFIG} count={22} />
      <InstancedOliveTrees terrain={CORFU_TERRAIN_CONFIG} count={11} />
      <InstancedScrubAndRocks terrain={CORFU_TERRAIN_CONFIG} rockCount={52} />

      {/* Low Dry-Stone Retaining Walls & Winding Flagstone Path on Left Grounds */}
      <mesh castShadow receiveShadow position={[-7.2, -0.22, -2.6]} rotation={[0, 0.2, 0]}>
        <boxGeometry args={[2.8, 0.56, 0.36]} />
        <meshStandardMaterial color="#cfc3b0" roughness={0.94} />
      </mesh>
      <mesh castShadow receiveShadow position={[-7.8, -0.15, 2.2]} rotation={[0, -0.3, 0]}>
        <boxGeometry args={[2.4, 0.52, 0.34]} />
        <meshStandardMaterial color="#c4b8a4" roughness={0.94} />
      </mesh>
      {flagstoneSteps.map(([sx, sy, sz], i) => (
        <mesh key={`flag-${i}`} receiveShadow position={[sx, sy, sz]} rotation={[0, i * 0.4, 0]}>
          <cylinderGeometry args={[0.38, 0.42, 0.08, 7]} />
          <meshStandardMaterial color="#dcd0be" roughness={0.9} />
        </mesh>
      ))}

      {/* Staggered Coastal Limestone Shoreline Boulders hugging the waterline */}
      {[
        [5.9, -2.02, -4.4, 0.85],
        [7.1, -2.05, -2.8, 1.05],
        [7.4, -2.0, -0.9, 0.78],
        [6.8, -2.04, 1.6, 0.92],
        [4.2, -2.06, -5.6, 1.15],
        [1.5, -2.05, -5.9, 0.88],
        [-2.2, -2.02, -5.8, 0.95],
        [-5.4, -2.0, -5.2, 0.82],
      ].map(([bx, by, bz, bs], i) => (
        <mesh
          key={`shore-rock-${i}`}
          position={[bx, by, bz]}
          scale={[bs * 1.3, bs * 0.65, bs]}
          rotation={[0.15, i * 0.9, 0.1]}
        >
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color="#d8cbb6" roughness={0.94} />
        </mesh>
      ))}

      {/* Living Ionian Sea & Distant Island Ridges & Drifting Sailboats */}
      <AnimatedWater
        position={[2, -2.14, -6]}
        radius={115}
        shoreRadius={15}
        shallowColor="#2ca3ab"
        deepColor="#144e82"
        nightFactor={nightFactor}
        ecoMode={ecoMode}
      />
      <DistantIonianIslands nightFactor={nightFactor} />
      <DriftingSailboat
        centerX={6}
        centerZ={-20}
        radiusX={12}
        radiusZ={5}
        speed={0.055}
        phaseOffset={0.4}
        ecoMode={ecoMode}
      />
      <DriftingSailboat
        centerX={18}
        centerZ={-14}
        radiusX={8}
        radiusZ={6}
        speed={0.042}
        phaseOffset={3.1}
        ecoMode={ecoMode}
      />

      {/* Stepped Villa Limestone Foundation Slab */}
      <mesh receiveShadow castShadow position={[0, -0.26, -0.15]}>
        <boxGeometry args={[11.6, 0.52, 7.1]} />
        <meshStandardMaterial color="#d8cfc0" roughness={0.92} />
      </mesh>

      {/* Indoor Terracotta Tile Floor (bedroom-alcove & living-kitchen) */}
      {tiles.map((t, i) => (
        <mesh key={i} receiveShadow position={[t.x, 0.006, t.z]}>
          <boxGeometry args={[0.96, 0.02, 0.96]} />
          <meshStandardMaterial color={t.color} roughness={0.82} />
        </mesh>
      ))}

      {/* Sea Terrace Sunlit Limestone Paving (x = 2.2..5.6) */}
      <mesh receiveShadow position={[3.9, 0.01, -0.15]}>
        <boxGeometry args={[3.4, 0.025, 6.7]} />
        <meshStandardMaterial color="#e5dccb" roughness={0.88} />
      </mesh>

      {/* Exterior -X Wall (x = -5.6) */}
      <mesh castShadow receiveShadow position={[-5.6, 1.8, -0.15]}>
        <boxGeometry args={[0.28, 3.6, 6.98]} />
        <meshStandardMaterial color="#f4ede2" roughness={0.9} />
      </mesh>
      <mesh receiveShadow position={[-5.44, 0.08, -0.15]}>
        <boxGeometry args={[0.05, 0.16, 6.65]} />
        <meshStandardMaterial color="#b76646" roughness={0.85} />
      </mesh>

      {/* Exterior -Z Wall (z = -3.5) with Bedroom Arched Sea-Breeze Window */}
      <mesh castShadow receiveShadow position={[-5.1, 1.8, -3.5]}>
        <boxGeometry args={[1.28, 3.6, 0.28]} />
        <meshStandardMaterial color="#f4ede2" roughness={0.9} />
      </mesh>
      <mesh castShadow receiveShadow position={[-3.8, 0.55, -3.5]}>
        <boxGeometry args={[1.45, 1.1, 0.28]} />
        <meshStandardMaterial color="#f4ede2" roughness={0.9} />
      </mesh>
      <mesh castShadow receiveShadow position={[-3.8, 3.08, -3.5]}>
        <boxGeometry args={[1.45, 1.04, 0.28]} />
        <meshStandardMaterial color="#f4ede2" roughness={0.9} />
      </mesh>
      <mesh castShadow receiveShadow position={[-0.45, 1.8, -3.5]}>
        <boxGeometry args={[5.3, 3.6, 0.28]} />
        <meshStandardMaterial color="#f4ede2" roughness={0.9} />
      </mesh>
      <mesh castShadow position={[-3.8, 1.1, -3.48]}>
        <boxGeometry args={[1.52, 0.08, 0.34]} />
        <meshStandardMaterial color="#875d3f" roughness={0.78} />
      </mesh>

      {/* Interior Partition Wall at x = -2.0 (Bedroom <-> Living) with Arched Doorway */}
      <mesh castShadow receiveShadow position={[-2.0, 1.8, -2.18]}>
        <boxGeometry args={[0.24, 3.6, 2.66]} />
        <meshStandardMaterial color="#f4ede2" roughness={0.9} />
      </mesh>
      <mesh castShadow receiveShadow position={[-2.0, 1.8, 2.02]}>
        <boxGeometry args={[0.24, 3.6, 2.36]} />
        <meshStandardMaterial color="#f4ede2" roughness={0.9} />
      </mesh>
      <mesh castShadow receiveShadow position={[-2.0, 3.12, 0.0]}>
        <boxGeometry args={[0.24, 0.96, 1.72]} />
        <meshStandardMaterial color="#f4ede2" roughness={0.9} />
      </mesh>
      <mesh castShadow position={[-2.0, 2.55, -0.72]} rotation={[Math.PI / 4, 0, 0]}>
        <boxGeometry args={[0.25, 0.4, 0.4]} />
        <meshStandardMaterial color="#f4ede2" roughness={0.9} />
      </mesh>
      <mesh castShadow position={[-2.0, 2.55, 0.72]} rotation={[Math.PI / 4, 0, 0]}>
        <boxGeometry args={[0.25, 0.4, 0.4]} />
        <meshStandardMaterial color="#f4ede2" roughness={0.9} />
      </mesh>

      {/* Partition/Facade Wall at x = +2.2 (Living <-> Sea Terrace) */}
      <mesh castShadow receiveShadow position={[2.2, 1.8, -2.3]}>
        <boxGeometry args={[0.24, 3.6, 2.4]} />
        <meshStandardMaterial color="#f4ede2" roughness={0.9} />
      </mesh>
      <mesh castShadow receiveShadow position={[2.2, 1.8, 2.05]}>
        <boxGeometry args={[0.24, 3.6, 2.3]} />
        <meshStandardMaterial color="#f4ede2" roughness={0.9} />
      </mesh>
      <mesh castShadow receiveShadow position={[2.2, 3.12, -0.1]}>
        <boxGeometry args={[0.24, 0.96, 2.02]} />
        <meshStandardMaterial color="#f4ede2" roughness={0.9} />
      </mesh>
      <mesh castShadow position={[2.2, 2.54, -0.95]} rotation={[Math.PI / 4, 0, 0]}>
        <boxGeometry args={[0.25, 0.42, 0.42]} />
        <meshStandardMaterial color="#f4ede2" roughness={0.9} />
      </mesh>
      <mesh castShadow position={[2.2, 2.54, 0.75]} rotation={[Math.PI / 4, 0, 0]}>
        <boxGeometry args={[0.25, 0.42, 0.42]} />
        <meshStandardMaterial color="#f4ede2" roughness={0.9} />
      </mesh>

      {/* --- ZONE 1: BEDROOM ALCOVE --- */}
      <mesh receiveShadow position={[-3.95, 0.02, 1.2]}>
        <boxGeometry args={[2.3, 0.025, 2.4]} />
        <meshStandardMaterial color="#e6dac8" roughness={0.95} />
      </mesh>
      <mesh receiveShadow position={[-3.95, 0.025, 1.2]}>
        <boxGeometry args={[1.8, 0.026, 1.9]} />
        <meshStandardMaterial color="#4b86b4" roughness={0.95} />
      </mesh>

      <group position={[-4.1, 0, 1.85]}>
        <mesh castShadow receiveShadow position={[0, 0.22, 0]}>
          <boxGeometry args={[2.1, 0.26, 1.45]} />
          <meshStandardMaterial color="#2f3238" roughness={0.5} metalness={0.5} />
        </mesh>
        <mesh castShadow position={[-1.0, 0.65, 0]}>
          <boxGeometry args={[0.08, 0.96, 1.45]} />
          <meshStandardMaterial color="#25282e" roughness={0.45} metalness={0.6} />
        </mesh>
        <mesh castShadow receiveShadow position={[0.04, 0.42, 0]}>
          <boxGeometry args={[1.92, 0.22, 1.32]} />
          <meshStandardMaterial color="#f6f1e9" roughness={0.9} />
        </mesh>
        <mesh castShadow receiveShadow position={[0.42, 0.45, 0]}>
          <boxGeometry args={[1.18, 0.24, 1.35]} />
          <meshStandardMaterial color="#cc7351" roughness={0.92} />
        </mesh>
        <mesh castShadow position={[-0.72, 0.57, -0.32]}>
          <boxGeometry args={[0.36, 0.14, 0.48]} />
          <meshStandardMaterial color="#fbf7f0" roughness={0.85} />
        </mesh>
        <mesh castShadow position={[-0.72, 0.57, 0.32]}>
          <boxGeometry args={[0.36, 0.14, 0.48]} />
          <meshStandardMaterial color="#fbf7f0" roughness={0.85} />
        </mesh>
      </group>

      <group position={[-5.05, 0, 0.62]}>
        <mesh castShadow receiveShadow position={[0, 0.28, 0]}>
          <cylinderGeometry args={[0.25, 0.22, 0.56, 14]} />
          <meshStandardMaterial color="#8f6241" roughness={0.78} />
        </mesh>
        <mesh castShadow position={[0, 0.66, 0]}>
          <cylinderGeometry args={[0.06, 0.08, 0.2, 10]} />
          <meshStandardMaterial color="#c46d4c" roughness={0.75} />
        </mesh>
        <mesh castShadow position={[0, 0.82, 0]}>
          <cylinderGeometry args={[0.11, 0.17, 0.2, 14]} />
          <meshStandardMaterial
            color={lampsOn ? '#fff0cf' : '#ebe3d5'}
            emissive={lampsOn ? '#ff9d3b' : '#000000'}
            emissiveIntensity={lampsOn ? 1.1 : 0}
            roughness={0.5}
          />
        </mesh>
        {lampsOn && (
          <pointLight
            position={[0, 0.84, 0]}
            color="#ffab4e"
            intensity={1.9}
            distance={5.0}
            decay={1.8}
          />
        )}
      </group>

      <WallSconce position={[-5.42, 2.2, -1.5]} rotationY={Math.PI / 2} on={lampsOn} />

      {/* --- ZONE 2: LIVING & KITCHEN --- */}
      <group position={[-1.05, 0, -2.9]}>
        <mesh castShadow receiveShadow position={[0, 0.44, 0]}>
          <boxGeometry args={[0.98, 0.88, 0.85]} />
          <meshStandardMaterial color="#e8e2d7" roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.89, 0]}>
          <boxGeometry args={[0.92, 0.04, 0.8]} />
          <meshStandardMaterial color="#363940" roughness={0.5} />
        </mesh>
        <mesh castShadow position={[0.12, 1.03, 0.08]}>
          <cylinderGeometry args={[0.14, 0.13, 0.2, 14]} />
          <meshStandardMaterial color="#c97442" roughness={0.35} metalness={0.55} />
        </mesh>
      </group>

      <group position={[0.55, 0, -2.9]}>
        <mesh castShadow receiveShadow position={[0, 0.42, 0]}>
          <boxGeometry args={[1.45, 0.84, 0.84]} />
          <meshStandardMaterial color="#d8c3a5" roughness={0.85} />
        </mesh>
        <mesh castShadow receiveShadow position={[0, 0.87, 0.02]}>
          <boxGeometry args={[1.52, 0.07, 0.9]} />
          <meshStandardMaterial color="#9c6b45" roughness={0.72} />
        </mesh>
        <mesh castShadow position={[-0.28, 0.99, 0.05]}>
          <cylinderGeometry args={[0.1, 0.13, 0.18, 12]} />
          <meshStandardMaterial color="#3c7a89" roughness={0.35} />
        </mesh>
        <mesh castShadow position={[0.25, 0.96, 0.1]}>
          <cylinderGeometry args={[0.055, 0.05, 0.11, 12]} />
          <meshStandardMaterial color="#f5efe6" roughness={0.4} />
        </mesh>
      </group>

      <group position={[-0.55, 0, -0.95]}>
        <mesh castShadow receiveShadow position={[0, 0.72, 0]}>
          <cylinderGeometry args={[0.56, 0.56, 0.06, 20]} />
          <meshStandardMaterial color="#9e6d48" roughness={0.72} />
        </mesh>
        <mesh castShadow position={[0, 0.36, 0]}>
          <cylinderGeometry args={[0.08, 0.14, 0.7, 12]} />
          <meshStandardMaterial color="#7d5336" roughness={0.78} />
        </mesh>
        <mesh castShadow receiveShadow position={[0, 0.04, 0]}>
          <cylinderGeometry args={[0.32, 0.36, 0.06, 16]} />
          <meshStandardMaterial color="#7d5336" roughness={0.78} />
        </mesh>
        <mesh castShadow position={[0.08, 0.79, -0.08]}>
          <cylinderGeometry args={[0.14, 0.08, 0.08, 12]} />
          <meshStandardMaterial color="#457b9d" roughness={0.35} />
        </mesh>
        <group position={[0, 0, 0.6]}>
          <mesh castShadow receiveShadow position={[0, 0.42, 0]}>
            <boxGeometry args={[0.46, 0.06, 0.44]} />
            <meshStandardMaterial color="#8d6040" roughness={0.75} />
          </mesh>
          <mesh castShadow position={[0, 0.68, 0.19]}>
            <boxGeometry args={[0.46, 0.48, 0.06]} />
            <meshStandardMaterial color="#8d6040" roughness={0.75} />
          </mesh>
          {[
            [-0.18, 0.21, -0.17],
            [0.18, 0.21, -0.17],
            [-0.18, 0.21, 0.17],
            [0.18, 0.21, 0.17],
          ].map(([x, y, z], i) => (
            <mesh key={i} castShadow position={[x, y, z]}>
              <cylinderGeometry args={[0.025, 0.02, 0.42, 8]} />
              <meshStandardMaterial color="#6e492e" roughness={0.8} />
            </mesh>
          ))}
        </group>
      </group>

      <mesh receiveShadow position={[0.15, 0.02, 1.55]}>
        <boxGeometry args={[2.9, 0.025, 2.3]} />
        <meshStandardMaterial color="#e6dac8" roughness={0.95} />
      </mesh>
      <mesh receiveShadow position={[0.15, 0.025, 1.55]}>
        <boxGeometry args={[2.35, 0.026, 1.8]} />
        <meshStandardMaterial color="#d5b895" roughness={0.95} />
      </mesh>

      <group position={[-1.68, 0, 1.8]} rotation={[0, Math.PI / 2, 0]}>
        <mesh castShadow receiveShadow position={[0, 0.28, 0]}>
          <boxGeometry args={[1.45, 0.5, 0.46]} />
          <meshStandardMaterial color="#8f6343" roughness={0.78} />
        </mesh>
        <mesh castShadow position={[0, 0.88, -0.02]}>
          <boxGeometry args={[1.18, 0.68, 0.08]} />
          <meshStandardMaterial color="#2c2d34" roughness={0.5} />
        </mesh>
        <TvScreenGlow
          active={tvActive}
          width={1.06}
          height={0.58}
          position={[0, 0.88, 0.028]}
          lightOffset={[0, 0.02, 0.55]}
        />
      </group>

      <group position={[0.25, 0, 1.8]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh castShadow receiveShadow position={[0, 0.22, 0]}>
          <boxGeometry args={[1.65, 0.36, 0.84]} />
          <meshStandardMaterial color="#e8dfd1" roughness={0.9} />
        </mesh>
        <mesh castShadow receiveShadow position={[0, 0.56, -0.32]}>
          <boxGeometry args={[1.65, 0.55, 0.2]} />
          <meshStandardMaterial color="#dfd4c4" roughness={0.9} />
        </mesh>
        <mesh castShadow position={[-0.75, 0.42, 0]}>
          <boxGeometry args={[0.18, 0.38, 0.84]} />
          <meshStandardMaterial color="#dfd4c4" roughness={0.9} />
        </mesh>
        <mesh castShadow position={[0.75, 0.42, 0]}>
          <boxGeometry args={[0.18, 0.38, 0.84]} />
          <meshStandardMaterial color="#dfd4c4" roughness={0.9} />
        </mesh>
        <mesh castShadow position={[-0.48, 0.52, -0.14]} rotation={[-0.2, 0, 0.18]}>
          <boxGeometry args={[0.3, 0.28, 0.12]} />
          <meshStandardMaterial color="#4b86b4" roughness={0.85} />
        </mesh>
        <mesh castShadow position={[0.48, 0.52, -0.14]} rotation={[-0.2, 0, -0.15]}>
          <boxGeometry args={[0.3, 0.28, 0.12]} />
          <meshStandardMaterial color="#d47250" roughness={0.85} />
        </mesh>
      </group>

      <group position={[1.35, 0, 2.05]} rotation={[0, -Math.PI * 0.65, 0]}>
        <mesh castShadow receiveShadow position={[0, 0.22, 0]}>
          <boxGeometry args={[0.88, 0.34, 0.84]} />
          <meshStandardMaterial color="#d9cebe" roughness={0.9} />
        </mesh>
        <mesh castShadow receiveShadow position={[0, 0.56, -0.32]}>
          <boxGeometry args={[0.88, 0.52, 0.2]} />
          <meshStandardMaterial color="#cfc2af" roughness={0.9} />
        </mesh>
        <mesh castShadow position={[-0.36, 0.4, 0]}>
          <boxGeometry args={[0.16, 0.34, 0.82]} />
          <meshStandardMaterial color="#cfc2af" roughness={0.9} />
        </mesh>
        <mesh castShadow position={[0.36, 0.4, 0]}>
          <boxGeometry args={[0.16, 0.34, 0.82]} />
          <meshStandardMaterial color="#cfc2af" roughness={0.9} />
        </mesh>
      </group>

      <WallSconce position={[-0.2, 2.25, -3.33]} rotationY={0} on={lampsOn} />
      <WallSconce position={[2.05, 2.25, 2.1]} rotationY={-Math.PI / 2} on={lampsOn} />

      {/* --- ZONE 3: SEA TERRACE --- */}
      <mesh castShadow receiveShadow position={[3.9, 0.4, -3.45]}>
        <boxGeometry args={[3.4, 0.78, 0.18]} />
        <meshStandardMaterial color="#efe8dc" roughness={0.9} />
      </mesh>
      <mesh castShadow receiveShadow position={[5.52, 0.4, -0.15]}>
        <boxGeometry args={[0.18, 0.78, 6.75]} />
        <meshStandardMaterial color="#efe8dc" roughness={0.9} />
      </mesh>

      {[
        [5.42, 1.5, -3.2],
        [5.42, 1.5, -0.1],
        [5.42, 1.5, 2.9],
      ].map(([x, y, z], i) => (
        <mesh key={`perg-post-${i}`} castShadow position={[x, y, z]}>
          <boxGeometry args={[0.16, 3.0, 0.16]} />
          <meshStandardMaterial color="#7d5438" roughness={0.82} />
        </mesh>
      ))}
      <mesh castShadow position={[5.42, 2.98, -0.15]}>
        <boxGeometry args={[0.2, 0.18, 6.45]} />
        <meshStandardMaterial color="#7d5438" roughness={0.82} />
      </mesh>
      {[-2.8, -1.7, -0.6, 0.5, 1.6, 2.7].map((z, i) => (
        <mesh key={`perg-beam-${i}`} castShadow position={[3.85, 3.06, z]}>
          <boxGeometry args={[3.35, 0.12, 0.12]} />
          <meshStandardMaterial color="#8c6142" roughness={0.82} />
        </mesh>
      ))}

      <BougainvilleaPergolaVines />

      <OliveOrLemonTree position={[4.85, 0, -2.55]} />
      <OliveOrLemonTree position={[3.05, 0, -2.75]} withLemons />
      {/* Hillside olive tree outside villa on the left headland */}
      <OliveOrLemonTree position={[-6.8, -0.45, -1.1]} />

      <group position={[4.15, 2.65, 0.3]}>
        <mesh position={[0, 0.18, 0]}>
          <cylinderGeometry args={[0.015, 0.015, 0.36, 6]} />
          <meshStandardMaterial color="#3c342e" roughness={0.6} />
        </mesh>
        <mesh castShadow>
          <cylinderGeometry args={[0.12, 0.1, 0.24, 8]} />
          <meshStandardMaterial
            color={lampsOn ? '#ffe7b3' : '#d5cab8'}
            emissive={lampsOn ? '#ff9d3b' : '#000000'}
            emissiveIntensity={lampsOn ? 0.9 : 0}
            transparent
            opacity={0.78}
            roughness={0.35}
          />
        </mesh>
        <FlickeringFlame
          position={[0, -0.02, 0]}
          active={lampsOn}
          scale={1.1}
          withLight
          lightIntensity={2.1}
          lightDistance={6.5}
          lightOffset={[0, -0.08, 0]}
        />
      </group>

      <group position={[4.1, 0, 0.75]} rotation={[0, -Math.PI * 0.22, 0]}>
        <mesh castShadow receiveShadow position={[0, 0.16, 0]}>
          <boxGeometry args={[0.92, 0.22, 1.38]} />
          <meshStandardMaterial color="#8d6242" roughness={0.8} />
        </mesh>
        <mesh castShadow receiveShadow position={[0, 0.3, 0.02]}>
          <boxGeometry args={[0.84, 0.12, 1.26]} />
          <meshStandardMaterial color="#f2eadc" roughness={0.92} />
        </mesh>
        <mesh castShadow position={[0, 0.56, -0.52]} rotation={[0.3, 0, 0]}>
          <boxGeometry args={[0.84, 0.46, 0.14]} />
          <meshStandardMaterial color="#f2eadc" roughness={0.92} />
        </mesh>
        <mesh castShadow position={[0, 0.44, -0.36]}>
          <boxGeometry args={[0.42, 0.22, 0.14]} />
          <meshStandardMaterial color="#4b86b4" roughness={0.85} />
        </mesh>
      </group>

      <group position={[4.95, 0, 1.45]}>
        <mesh castShadow receiveShadow position={[0, 0.24, 0]}>
          <cylinderGeometry args={[0.25, 0.22, 0.48, 12]} />
          <meshStandardMaterial color="#d8cfc0" roughness={0.85} />
        </mesh>
        <mesh castShadow position={[0, 0.5, 0]}>
          <cylinderGeometry args={[0.28, 0.28, 0.04, 14]} />
          <meshStandardMaterial color="#457b9d" roughness={0.5} />
        </mesh>
      </group>
    </group>
  );
};
