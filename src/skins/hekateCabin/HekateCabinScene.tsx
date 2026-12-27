import React, { useMemo } from 'react';
import { sampleTerrainHeight } from '../../engine/world/noise';
import { HEKATE_TERRAIN_CONFIG } from '../../engine/world/terrainPresets';
import { AnimatedWater } from '../../components/environment/AnimatedWater';
import {
  InstancedFernsAndBoulders,
  InstancedPineForest,
} from '../../components/environment/InstancedFoliage';
import {
  ProceduralTerrain,
  type TerrainPalette,
} from '../../components/environment/ProceduralTerrain';
import { FlickeringFlame } from '../../components/fx/FlickeringFlame';
import { TvScreenGlow } from '../../components/fx/TvScreenGlow';
import type { SkinSceneProps } from '../types';

const HEKATE_TERRAIN_PALETTE: TerrainPalette = {
  flatColor: '#2c4727',
  grassColor: '#21381e',
  slopeRockColor: '#4c544d',
  lowShoreColor: '#362a1f',
  pathColor: '#2f2318',
};

const CROSSROADS_FOOTPATH: ReadonlyArray<readonly [number, number]> = [
  [4.4, 3.6],
  [4.95, 4.05],
  [5.55, 4.45],
  [6.2, 4.75],
  [6.95, 4.6],
  [7.7, 4.35],
  [8.45, 4.05],
  [6.55, 5.45],
  [6.95, 6.2],
  [7.4, 6.95],
];

function HeroPineTree({
  position,
  scale = 1,
  shade = '#264733',
}: {
  position: [number, number, number];
  scale?: number;
  shade?: string;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh castShadow position={[0, 0.7, 0]}>
        <cylinderGeometry args={[0.14, 0.22, 1.4, 8]} />
        <meshStandardMaterial color="#4e3627" roughness={0.95} />
      </mesh>
      <mesh castShadow position={[0, 1.65, 0]}>
        <coneGeometry args={[1.05, 1.5, 8]} />
        <meshStandardMaterial color={shade} roughness={0.9} />
      </mesh>
      <mesh castShadow position={[0, 2.45, 0]}>
        <coneGeometry args={[0.82, 1.35, 8]} />
        <meshStandardMaterial color={shade} roughness={0.9} />
      </mesh>
      <mesh castShadow position={[0, 3.15, 0]}>
        <coneGeometry args={[0.56, 1.1, 8]} />
        <meshStandardMaterial color="#2f573e" roughness={0.88} />
      </mesh>
    </group>
  );
}

function DriedHerbBundle({
  position,
  color,
}: {
  position: [number, number, number];
  color: string;
}) {
  return (
    <group position={position}>
      <mesh position={[0, 0.14, 0]}>
        <cylinderGeometry args={[0.008, 0.008, 0.28, 6]} />
        <meshStandardMaterial color="#c4a77d" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.01, 0]}>
        <cylinderGeometry args={[0.032, 0.032, 0.035, 8]} />
        <meshStandardMaterial color="#b59467" roughness={0.9} />
      </mesh>
      <mesh castShadow position={[0, -0.15, 0]}>
        <coneGeometry args={[0.09, 0.34, 7]} />
        <meshStandardMaterial color={color} roughness={0.92} />
      </mesh>
      <mesh castShadow position={[0.03, -0.18, 0.02]} rotation={[0.1, 0, -0.12]}>
        <coneGeometry args={[0.06, 0.28, 6]} />
        <meshStandardMaterial color="#586949" roughness={0.92} />
      </mesh>
    </group>
  );
}

function BlackPillarCandle({
  position,
  height = 0.24,
  lit,
  phaseSeed = 0,
}: {
  position: [number, number, number];
  height?: number;
  lit: boolean;
  phaseSeed?: number;
}) {
  return (
    <group position={position}>
      <mesh castShadow position={[0, height / 2, 0]}>
        <cylinderGeometry args={[0.04, 0.044, height, 10]} />
        <meshStandardMaterial color="#1b1a20" roughness={0.65} />
      </mesh>
      <FlickeringFlame
        position={[0, height + 0.042, 0]}
        active={lit}
        scale={0.85}
        phaseSeed={phaseSeed}
      />
    </group>
  );
}

function WoodstoveHearth({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh receiveShadow castShadow position={[0, 0.05, 0.1]}>
        <boxGeometry args={[1.28, 0.1, 1.0]} />
        <meshStandardMaterial color="#595a5e" roughness={0.94} />
      </mesh>
      <mesh receiveShadow castShadow position={[0, 1.15, -0.28]}>
        <boxGeometry args={[1.15, 2.25, 0.3]} />
        <meshStandardMaterial color="#67676b" roughness={0.92} />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 0.5, 0.08]}>
        <boxGeometry args={[0.64, 0.68, 0.56]} />
        <meshStandardMaterial color="#25262b" roughness={0.62} metalness={0.45} />
      </mesh>
      <mesh castShadow position={[0, 1.85, -0.02]}>
        <cylinderGeometry args={[0.1, 0.1, 2.2, 12]} />
        <meshStandardMaterial color="#232429" roughness={0.55} metalness={0.5} />
      </mesh>
      <mesh position={[0, 0.48, 0.365]}>
        <planeGeometry args={[0.36, 0.28]} />
        <meshStandardMaterial
          color="#ff9933"
          emissive="#ff5e14"
          emissiveIntensity={1.5}
          roughness={0.3}
        />
      </mesh>
      <FlickeringFlame
        position={[-0.06, 0.46, 0.32]}
        active
        scale={1.85}
        color="#ffd166"
        emissiveColor="#ff7b1c"
        withLight
        lightIntensity={2.5}
        lightDistance={6.6}
        lightOffset={[0.06, 0.14, 0.35]}
        phaseSeed={0.5}
      />
      <FlickeringFlame
        position={[0.07, 0.44, 0.32]}
        active
        scale={1.5}
        color="#ffb703"
        emissiveColor="#ff6d00"
        phaseSeed={2.1}
      />
      {[
        [-0.46, 0.16, 0.14],
        [-0.46, 0.16, 0.28],
        [-0.46, 0.26, 0.21],
      ].map(([x, y, z], i) => (
        <mesh
          key={i}
          castShadow
          position={[x, y, z]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <cylinderGeometry args={[0.055, 0.055, 0.34, 7]} />
          <meshStandardMaterial color="#704a2d" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

function HekateAltarAndShelf({ lit }: { lit: boolean }) {
  return (
    <group position={[1.62, 0, -3.15]}>
      <mesh castShadow receiveShadow position={[0, 0.52, 0]}>
        <boxGeometry args={[1.22, 1.04, 0.46]} />
        <meshStandardMaterial color="#4c3222" roughness={0.82} />
      </mesh>
      <mesh position={[0, 1.05, 0]}>
        <boxGeometry args={[0.78, 0.02, 0.42]} />
        <meshStandardMaterial color="#2a2233" roughness={0.92} />
      </mesh>

      <BlackPillarCandle position={[-0.32, 1.06, -0.02]} height={0.26} lit={lit} phaseSeed={0.3} />
      <BlackPillarCandle position={[-0.2, 1.06, 0.06]} height={0.18} lit={lit} phaseSeed={1.7} />
      <BlackPillarCandle position={[0.32, 1.06, -0.02]} height={0.24} lit={lit} phaseSeed={3.2} />
      {lit && (
        <pointLight
          position={[0, 1.48, 0.22]}
          color="#ffaa4f"
          intensity={1.6}
          distance={4.8}
          decay={1.9}
        />
      )}

      <mesh position={[0, 1.08, 0.02]}>
        <cylinderGeometry args={[0.1, 0.08, 0.03, 12]} />
        <meshStandardMaterial color="#c99b42" roughness={0.35} metalness={0.65} />
      </mesh>
      {[-0.038, 0, 0.038].map((kx, i) => (
        <group
          key={i}
          position={[kx, 1.1, 0.02]}
          rotation={[Math.PI / 2, 0, (i - 1) * 0.35]}
        >
          <mesh>
            <torusGeometry args={[0.022, 0.007, 6, 10]} />
            <meshStandardMaterial color="#d9ae4c" roughness={0.3} metalness={0.75} />
          </mesh>
          <mesh position={[0, -0.048, 0]}>
            <cylinderGeometry args={[0.006, 0.006, 0.07, 6]} />
            <meshStandardMaterial color="#d9ae4c" roughness={0.3} metalness={0.75} />
          </mesh>
        </group>
      ))}

      {[
        { pos: [0.46, 1.15, 0] as [number, number, number], col: '#a85a1c', h: 0.18 },
        { pos: [0.38, 1.12, 0.1] as [number, number, number], col: '#28664e', h: 0.13 },
        { pos: [-0.46, 1.14, 0.05] as [number, number, number], col: '#294c80', h: 0.16 },
      ].map((jar, idx) => (
        <group key={idx} position={jar.pos}>
          <mesh castShadow>
            <cylinderGeometry args={[0.04, 0.044, jar.h, 10]} />
            <meshStandardMaterial
              color={jar.col}
              roughness={0.22}
              metalness={0.1}
              transparent
              opacity={0.86}
            />
          </mesh>
          <mesh position={[0, jar.h / 2 + 0.02, 0]}>
            <cylinderGeometry args={[0.024, 0.02, 0.04, 8]} />
            <meshStandardMaterial color="#b3885c" roughness={0.9} />
          </mesh>
        </group>
      ))}

      <group position={[0, 1.95, -0.22]}>
        <mesh>
          <cylinderGeometry args={[0.13, 0.13, 0.025, 20]} />
          <meshStandardMaterial color="#d8af57" roughness={0.32} metalness={0.72} />
        </mesh>
        <mesh position={[-0.24, 0, 0]} rotation={[0, 0, Math.PI * 0.68]}>
          <torusGeometry args={[0.1, 0.022, 8, 16, Math.PI * 1.15]} />
          <meshStandardMaterial color="#d8af57" roughness={0.32} metalness={0.72} />
        </mesh>
        <mesh position={[0.24, 0, 0]} rotation={[0, 0, -Math.PI * 0.83]}>
          <torusGeometry args={[0.1, 0.022, 8, 16, Math.PI * 1.15]} />
          <meshStandardMaterial color="#d8af57" roughness={0.32} metalness={0.72} />
        </mesh>
      </group>
    </group>
  );
}

function CrossroadsPathAndLantern({ lit }: { lit: boolean }) {
  const stones = useMemo(() => {
    const coords: Array<[number, number]> = [
      // Main path from porch steps out to crossroads fork
      [4.4, 3.6],
      [4.95, 4.05],
      [5.55, 4.45],
      [6.2, 4.75],
      // Branch A -> right toward forest stream
      [6.95, 4.6],
      [7.7, 4.35],
      [8.45, 4.05],
      // Branch B -> forward-right into clearing
      [6.55, 5.45],
      [6.95, 6.2],
      [7.4, 6.95],
    ];
    return coords.map(([x, z]) => ({
      x,
      y: sampleTerrainHeight(x, z, HEKATE_TERRAIN_CONFIG) + 0.03,
      z,
    }));
  }, []);

  const postY = useMemo(
    () => sampleTerrainHeight(6.55, 4.05, HEKATE_TERRAIN_CONFIG),
    [],
  );

  return (
    <group>
      {/* Gravel-and-stepping-stone crossroads footpath */}
      {stones.map((s, i) => (
        <mesh
          key={`step-${i}`}
          receiveShadow
          position={[s.x, s.y, s.z]}
          rotation={[0, i * 0.55, 0]}
        >
          <cylinderGeometry args={[0.32, 0.36, 0.06, 7]} />
          <meshStandardMaterial color="#6e6d68" roughness={0.94} />
        </mesh>
      ))}

      {/* Weathered Wooden Crossroads Lantern Post */}
      <group position={[6.55, postY, 4.05]}>
        {/* Upright cedar post */}
        <mesh castShadow receiveShadow position={[0, 0.95, 0]}>
          <boxGeometry args={[0.14, 1.9, 0.14]} />
          <meshStandardMaterial color="#4b3424" roughness={0.9} />
        </mesh>
        {/* Crossbar arm */}
        <mesh castShadow position={[0.24, 1.78, 0]}>
          <boxGeometry args={[0.56, 0.1, 0.1]} />
          <meshStandardMaterial color="#4b3424" roughness={0.9} />
        </mesh>
        {/* Hanging lantern housing */}
        <mesh castShadow position={[0.45, 1.54, 0]}>
          <cylinderGeometry args={[0.11, 0.09, 0.22, 8]} />
          <meshStandardMaterial
            color={lit ? '#ffe7b3' : '#cfc5b4'}
            emissive={lit ? '#ff9d3b' : '#000000'}
            emissiveIntensity={lit ? 0.95 : 0}
            transparent
            opacity={0.82}
            roughness={0.35}
          />
        </mesh>
        <FlickeringFlame
          position={[0.45, 1.52, 0]}
          active={lit}
          scale={1.05}
          withLight
          lightIntensity={2.2}
          lightDistance={7.0}
          lightOffset={[0, -0.05, 0]}
          phaseSeed={1.2}
        />
      </group>
    </group>
  );
}

function DistantOlympicRidges({ nightFactor }: { nightFactor: number }) {
  const nearRidgeColor = nightFactor > 0.5 ? '#121f26' : '#26444a';
  const farRidgeColor = nightFactor > 0.5 ? '#0e181f' : '#35565c';

  const ridges: Array<{
    pos: [number, number, number];
    scale: [number, number, number];
    rotY: number;
    far?: boolean;
  }> = [
    { pos: [-28, -1.6, -34], scale: [16, 7.2, 10], rotY: 0.25 },
    { pos: [-10, -1.6, -42], scale: [18, 8.6, 11], rotY: -0.1, far: true },
    { pos: [12, -1.6, -40], scale: [17, 7.8, 10], rotY: 0.35, far: true },
    { pos: [30, -1.6, -30], scale: [15, 6.8, 10], rotY: -0.4 },
    { pos: [-34, -1.6, -12], scale: [14, 6.0, 12], rotY: 0.6, far: true },
    { pos: [36, -1.6, -6], scale: [14, 5.8, 12], rotY: -0.5, far: true },
  ];

  return (
    <group>
      {ridges.map((r, i) => (
        <mesh
          key={`ridge-${i}`}
          position={r.pos}
          scale={r.scale}
          rotation={[0, r.rotY, 0]}
          castShadow={false}
        >
          <coneGeometry args={[1, 1.5, 6]} />
          <meshStandardMaterial
            color={r.far ? farRidgeColor : nearRidgeColor}
            roughness={0.96}
          />
        </mesh>
      ))}
    </group>
  );
}

export const HekateCabinScene: React.FC<SkinSceneProps> = ({
  lampsOn,
  nightFactor,
  residentState,
  ecoMode = false,
}) => {
  const planks = useMemo(() => {
    const items: Array<{ z: number; color: string }> = [];
    const tones = ['#7c5539', '#734d33', '#845b3e', '#6d482f'];
    for (let i = 0; i < 13; i++) {
      items.push({ z: -3.15 + i * 0.5, color: tones[i % tones.length] });
    }
    return items;
  }, []);

  const riverStones = useMemo(() => {
    const pts: Array<[number, number]> = [
      [6.1, -5.2],
      [6.3, -3.1],
      [6.4, -0.8],
      [6.7, 1.1],
      [10.4, -4.6],
      [10.8, -2.0],
      [10.5, 0.8],
      [9.4, 2.2],
    ];
    return pts.map(([x, z]) => ({
      x,
      y: sampleTerrainHeight(x, z, HEKATE_TERRAIN_CONFIG) + 0.08,
      z,
    }));
  }, []);

  const tvActive = residentState === 'WATCH_TV';

  return (
    <group>
      {/* Sculpted Mossy Woodland Clearing Terrain with Carved Crossroads Footpath */}
      <ProceduralTerrain
        config={HEKATE_TERRAIN_CONFIG}
        palette={HEKATE_TERRAIN_PALETTE}
        sizeX={52}
        sizeZ={48}
        segmentsX={72}
        segmentsZ={72}
        footpathPoints={CROSSROADS_FOOTPATH}
      />

      {/* Dense Instanced Evergreen Pine Forest + Ferns & Mossy Boulders */}
      <InstancedPineForest terrain={HEKATE_TERRAIN_CONFIG} count={68} />
      <InstancedFernsAndBoulders terrain={HEKATE_TERRAIN_CONFIG} />

      {/* Hero Shadow-Casting Pines framing the immediate clearing */}
      <HeroPineTree position={[-7.6, -0.42, -5.2]} scale={1.35} shade="#234330" />
      <HeroPineTree position={[-1.5, -0.46, -6.5]} scale={1.45} shade="#1e3b29" />
      <HeroPineTree position={[3.2, -0.44, -6.2]} scale={1.3} shade="#284c36" />
      <HeroPineTree position={[-7.9, -0.38, 1.8]} scale={1.2} shade="#264733" />

      {/* Fallen Mossy Timber Log */}
      <mesh
        castShadow
        receiveShadow
        position={[-7.4, -0.32, -1.6]}
        rotation={[0.08, 0.45, Math.PI / 2]}
      >
        <cylinderGeometry args={[0.2, 0.24, 2.4, 8]} />
        <meshStandardMaterial color="#4e3727" roughness={0.95} />
      </mesh>

      {/* Winding Woodland Pond / Rain-Fed Forest Stream & River Stones */}
      <AnimatedWater
        position={[8.6, -1.04, -2.0]}
        radius={5.8}
        shoreRadius={2.9}
        scaleXZ={[0.72, 1.68]}
        shallowColor="#2e6773"
        deepColor="#173a47"
        nightFactor={nightFactor}
        ecoMode={ecoMode}
      />
      {riverStones.map((rs, i) => (
        <mesh
          key={`river-stone-${i}`}
          receiveShadow
          position={[rs.x, rs.y, rs.z]}
          rotation={[0.2, i * 0.8, 0.1]}
        >
          <dodecahedronGeometry args={[0.24 + (i % 3) * 0.06, 0]} />
          <meshStandardMaterial color="#5c625c" roughness={0.92} />
        </mesh>
      ))}

      {/* Crossroads Footpath & Weathered Lantern Post */}
      <CrossroadsPathAndLantern lit={lampsOn} />

      {/* Distant Misty Olympic Mountain Ridges */}
      <DistantOlympicRidges nightFactor={nightFactor} />

      {/* Grounded Fieldstone Foundation (no chicken legs!) */}
      <mesh receiveShadow castShadow position={[0, -0.28, -0.15]}>
        <boxGeometry args={[11.6, 0.56, 7.1]} />
        <meshStandardMaterial color="#585a57" roughness={0.95} />
      </mesh>

      {/* Indoor Wide-Plank Oak Floor (x = -5.5..+2.3) */}
      {planks.map((p, i) => (
        <mesh key={i} receiveShadow position={[-1.65, 0.006, p.z]}>
          <boxGeometry args={[7.8, 0.02, 0.48]} />
          <meshStandardMaterial color={p.color} roughness={0.82} />
        </mesh>
      ))}

      {/* Outdoor Cedar Porch Planks (x = 2.3..5.6) */}
      {planks.map((p, i) => (
        <mesh key={`porch-plank-${i}`} receiveShadow position={[3.95, 0.02, p.z]}>
          <boxGeometry args={[3.3, 0.03, 0.46]} />
          <meshStandardMaterial color="#67462d" roughness={0.88} />
        </mesh>
      ))}

      {/* Exterior -X Wall (x = -5.6) */}
      <mesh castShadow receiveShadow position={[-5.6, 1.8, -0.15]}>
        <boxGeometry args={[0.28, 3.6, 6.98]} />
        <meshStandardMaterial color="#603e27" roughness={0.86} />
      </mesh>

      {/* Exterior -Z Wall (z = -3.5) across Kitchen & Hearth Hall with Picture Window */}
      <mesh castShadow receiveShadow position={[-2.95, 1.8, -3.5]}>
        <boxGeometry args={[5.3, 3.6, 0.28]} />
        <meshStandardMaterial color="#603e27" roughness={0.86} />
      </mesh>
      <mesh castShadow receiveShadow position={[0.4, 0.48, -3.5]}>
        <boxGeometry args={[1.45, 0.96, 0.28]} />
        <meshStandardMaterial color="#603e27" roughness={0.86} />
      </mesh>
      <mesh castShadow receiveShadow position={[0.4, 3.16, -3.5]}>
        <boxGeometry args={[1.45, 0.88, 0.28]} />
        <meshStandardMaterial color="#603e27" roughness={0.86} />
      </mesh>
      <mesh castShadow position={[0.4, 0.98, -3.48]}>
        <boxGeometry args={[1.55, 0.08, 0.34]} />
        <meshStandardMaterial color="#452a19" roughness={0.85} />
      </mesh>
      <mesh castShadow position={[0.4, 1.86, -3.5]}>
        <boxGeometry args={[0.06, 1.78, 0.14]} />
        <meshStandardMaterial color="#452a19" roughness={0.85} />
      </mesh>
      <mesh castShadow position={[0.4, 1.86, -3.5]}>
        <boxGeometry args={[1.45, 0.06, 0.14]} />
        <meshStandardMaterial color="#452a19" roughness={0.85} />
      </mesh>
      <mesh castShadow receiveShadow position={[1.7, 1.8, -3.5]}>
        <boxGeometry args={[1.22, 3.6, 0.28]} />
        <meshStandardMaterial color="#603e27" roughness={0.86} />
      </mesh>

      {/* Interior Partition Wall at x = -1.6 (Kitchen Nook <-> Hearth Hall) */}
      <mesh castShadow receiveShadow position={[-1.6, 1.8, -2.18]}>
        <boxGeometry args={[0.22, 3.6, 2.66]} />
        <meshStandardMaterial color="#583823" roughness={0.86} />
      </mesh>
      <mesh castShadow receiveShadow position={[-1.6, 1.8, 2.02]}>
        <boxGeometry args={[0.22, 3.6, 2.36]} />
        <meshStandardMaterial color="#583823" roughness={0.86} />
      </mesh>
      <mesh castShadow receiveShadow position={[-1.6, 3.08, 0]}>
        <boxGeometry args={[0.22, 1.04, 1.74]} />
        <meshStandardMaterial color="#583823" roughness={0.86} />
      </mesh>
      <mesh castShadow position={[-1.6, 1.3, -0.82]}>
        <boxGeometry args={[0.28, 2.6, 0.12]} />
        <meshStandardMaterial color="#3d2617" roughness={0.88} />
      </mesh>
      <mesh castShadow position={[-1.6, 1.3, 0.82]}>
        <boxGeometry args={[0.28, 2.6, 0.12]} />
        <meshStandardMaterial color="#3d2617" roughness={0.88} />
      </mesh>

      {/* Exterior/Porch Partition Wall at x = +2.3 (Hearth Hall <-> Woodland Porch) */}
      <mesh castShadow receiveShadow position={[2.3, 1.8, -2.2]}>
        <boxGeometry args={[0.24, 3.6, 2.6]} />
        <meshStandardMaterial color="#603e27" roughness={0.86} />
      </mesh>
      <mesh castShadow receiveShadow position={[2.3, 1.8, 2.05]}>
        <boxGeometry args={[0.24, 3.6, 2.3]} />
        <meshStandardMaterial color="#603e27" roughness={0.86} />
      </mesh>
      <mesh castShadow receiveShadow position={[2.3, 3.08, 0]}>
        <boxGeometry args={[0.24, 1.04, 1.72]} />
        <meshStandardMaterial color="#603e27" roughness={0.86} />
      </mesh>
      <mesh castShadow position={[2.3, 1.3, -0.82]}>
        <boxGeometry args={[0.3, 2.6, 0.12]} />
        <meshStandardMaterial color="#3d2617" roughness={0.88} />
      </mesh>
      <mesh castShadow position={[2.3, 1.3, 0.82]}>
        <boxGeometry args={[0.3, 2.6, 0.12]} />
        <meshStandardMaterial color="#3d2617" roughness={0.88} />
      </mesh>

      {/* Overhead Exposed Ceiling Rafters & Hanging Dried Herb Bundles */}
      {[-4.4, -2.8, -0.8, 0.6, 1.8].map((x, i) => (
        <mesh key={`rafter-${i}`} castShadow position={[x, 3.48, -2.4]}>
          <boxGeometry args={[0.14, 0.18, 2.3]} />
          <meshStandardMaterial color="#472c1b" roughness={0.88} />
        </mesh>
      ))}
      <DriedHerbBundle position={[-4.4, 3.24, -1.75]} color="#6f5a87" />
      <DriedHerbBundle position={[-2.8, 3.24, -1.7]} color="#5e7350" />
      <DriedHerbBundle position={[-0.8, 3.24, -1.75]} color="#7f6b4b" />
      <DriedHerbBundle position={[0.6, 3.24, -1.72]} color="#6b5782" />
      <DriedHerbBundle position={[1.8, 3.24, -1.78]} color="#5e7350" />

      {/* --- ZONE 1: KITCHEN & SLEEPING ALCOVE --- */}
      <group position={[-4.95, 0, -2.5]}>
        <mesh castShadow receiveShadow position={[0, 0.44, 0]}>
          <boxGeometry args={[0.85, 0.88, 0.96]} />
          <meshStandardMaterial color="#3c4f44" roughness={0.78} />
        </mesh>
        <mesh position={[0, 0.89, 0]}>
          <boxGeometry args={[0.8, 0.04, 0.9]} />
          <meshStandardMaterial color="#24262b" roughness={0.5} />
        </mesh>
        <mesh castShadow position={[0.08, 1.03, -0.15]}>
          <cylinderGeometry args={[0.14, 0.13, 0.2, 14]} />
          <meshStandardMaterial color="#292c33" roughness={0.45} metalness={0.5} />
        </mesh>
      </group>

      <group position={[-4.95, 0, -1.05]}>
        <mesh castShadow receiveShadow position={[0, 0.42, 0]}>
          <boxGeometry args={[0.84, 0.84, 1.38]} />
          <meshStandardMaterial color="#4e3524" roughness={0.85} />
        </mesh>
        <mesh castShadow receiveShadow position={[0.02, 0.87, 0]}>
          <boxGeometry args={[0.9, 0.07, 1.44]} />
          <meshStandardMaterial color="#8d6241" roughness={0.72} />
        </mesh>
        <mesh castShadow position={[0.06, 0.99, -0.22]}>
          <cylinderGeometry args={[0.1, 0.13, 0.18, 12]} />
          <meshStandardMaterial color="#9e5a3c" roughness={0.35} metalness={0.45} />
        </mesh>
        <mesh castShadow position={[0.12, 0.96, 0.22]}>
          <cylinderGeometry args={[0.055, 0.05, 0.11, 12]} />
          <meshStandardMaterial color="#dcd3c6" roughness={0.4} />
        </mesh>
      </group>

      <group position={[-3.25, 0, -1.85]}>
        <mesh castShadow receiveShadow position={[0, 0.72, 0]}>
          <cylinderGeometry args={[0.52, 0.52, 0.06, 16]} />
          <meshStandardMaterial color="#6e472b" roughness={0.78} />
        </mesh>
        <mesh castShadow position={[0, 0.36, 0]}>
          <cylinderGeometry args={[0.08, 0.13, 0.7, 10]} />
          <meshStandardMaterial color="#573620" roughness={0.82} />
        </mesh>
        <mesh castShadow receiveShadow position={[0, 0.04, 0]}>
          <cylinderGeometry args={[0.3, 0.34, 0.06, 14]} />
          <meshStandardMaterial color="#573620" roughness={0.82} />
        </mesh>
        <group position={[0.6, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <mesh castShadow receiveShadow position={[0, 0.42, 0]}>
            <boxGeometry args={[0.44, 0.06, 0.42]} />
            <meshStandardMaterial color="#6b4429" roughness={0.8} />
          </mesh>
          <mesh castShadow position={[0, 0.68, 0.18]}>
            <boxGeometry args={[0.44, 0.48, 0.06]} />
            <meshStandardMaterial color="#6b4429" roughness={0.8} />
          </mesh>
          {[
            [-0.17, 0.21, -0.16],
            [0.17, 0.21, -0.16],
            [-0.17, 0.21, 0.16],
            [0.17, 0.21, 0.16],
          ].map(([x, y, z], i) => (
            <mesh key={i} castShadow position={[x, y, z]}>
              <cylinderGeometry args={[0.025, 0.02, 0.42, 8]} />
              <meshStandardMaterial color="#4f311d" roughness={0.82} />
            </mesh>
          ))}
        </group>
      </group>

      <group position={[-4.25, 0, 0.55]}>
        <mesh castShadow receiveShadow position={[0, 0.55, 0]}>
          <boxGeometry args={[2.1, 1.1, 0.24]} />
          <meshStandardMaterial color="#4c3120" roughness={0.85} />
        </mesh>
        <mesh castShadow position={[-0.45, 1.18, 0]}>
          <boxGeometry args={[0.45, 0.16, 0.16]} />
          <meshStandardMaterial color="#6b3e4b" roughness={0.8} />
        </mesh>
        <mesh castShadow position={[0.25, 1.18, 0]}>
          <boxGeometry args={[0.38, 0.16, 0.16]} />
          <meshStandardMaterial color="#3c5c4b" roughness={0.8} />
        </mesh>
      </group>

      <group position={[-4.15, 0, 2.05]}>
        <mesh castShadow receiveShadow position={[0, 0.22, 0]}>
          <boxGeometry args={[2.1, 0.3, 1.45]} />
          <meshStandardMaterial color="#593a24" roughness={0.82} />
        </mesh>
        <mesh castShadow receiveShadow position={[-0.98, 0.56, 0]}>
          <boxGeometry args={[0.12, 0.85, 1.45]} />
          <meshStandardMaterial color="#492e1c" roughness={0.82} />
        </mesh>
        <mesh castShadow receiveShadow position={[0.04, 0.42, 0]}>
          <boxGeometry args={[1.92, 0.22, 1.32]} />
          <meshStandardMaterial color="#e8dfd1" roughness={0.9} />
        </mesh>
        <mesh castShadow receiveShadow position={[0.42, 0.45, 0]}>
          <boxGeometry args={[1.18, 0.24, 1.35]} />
          <meshStandardMaterial color="#3c5c4b" roughness={0.92} />
        </mesh>
        <mesh castShadow position={[-0.72, 0.57, -0.32]}>
          <boxGeometry args={[0.36, 0.14, 0.48]} />
          <meshStandardMaterial color="#e3d8c8" roughness={0.85} />
        </mesh>
        <mesh castShadow position={[-0.72, 0.57, 0.32]}>
          <boxGeometry args={[0.36, 0.14, 0.48]} />
          <meshStandardMaterial color="#e3d8c8" roughness={0.85} />
        </mesh>
      </group>

      {/* --- ZONE 2: HEARTH HALL --- */}
      <WoodstoveHearth position={[-0.9, 0, -2.92]} />
      <HekateAltarAndShelf lit={lampsOn} />

      <mesh receiveShadow position={[0.45, 0.02, 0.25]}>
        <boxGeometry args={[2.95, 0.03, 2.75]} />
        <meshStandardMaterial color="#592e3b" roughness={0.96} />
      </mesh>
      <mesh receiveShadow position={[0.45, 0.025, 0.25]}>
        <boxGeometry args={[2.35, 0.032, 2.15]} />
        <meshStandardMaterial color="#7d4a3a" roughness={0.96} />
      </mesh>
      <mesh receiveShadow position={[0.45, 0.028, 0.25]}>
        <boxGeometry args={[1.55, 0.034, 1.35]} />
        <meshStandardMaterial color="#c99c63" roughness={0.95} />
      </mesh>

      <group position={[-1.24, 0, 1.85]} rotation={[0, Math.PI / 2, 0]}>
        <mesh castShadow receiveShadow position={[0, 0.28, 0]}>
          <boxGeometry args={[1.4, 0.52, 0.46]} />
          <meshStandardMaterial color="#583a27" roughness={0.82} />
        </mesh>
        <mesh castShadow position={[0, 0.88, -0.02]}>
          <boxGeometry args={[1.16, 0.66, 0.08]} />
          <meshStandardMaterial color="#252429" roughness={0.5} />
        </mesh>
        <TvScreenGlow
          active={tvActive}
          width={1.04}
          height={0.56}
          position={[0, 0.88, 0.026]}
          lightOffset={[0, 0.02, 0.55]}
        />
      </group>

      <group position={[0.45, 0, 1.85]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh castShadow receiveShadow position={[0, 0.22, 0]}>
          <boxGeometry args={[1.65, 0.36, 0.84]} />
          <meshStandardMaterial color="#445c4c" roughness={0.92} />
        </mesh>
        <mesh castShadow receiveShadow position={[0, 0.56, -0.32]}>
          <boxGeometry args={[1.65, 0.55, 0.2]} />
          <meshStandardMaterial color="#3b5142" roughness={0.92} />
        </mesh>
        <mesh castShadow position={[-0.75, 0.42, 0]}>
          <boxGeometry args={[0.18, 0.38, 0.84]} />
          <meshStandardMaterial color="#3b5142" roughness={0.92} />
        </mesh>
        <mesh castShadow position={[0.75, 0.42, 0]}>
          <boxGeometry args={[0.18, 0.38, 0.84]} />
          <meshStandardMaterial color="#3b5142" roughness={0.92} />
        </mesh>
        <mesh castShadow position={[-0.48, 0.52, -0.14]} rotation={[-0.2, 0, 0.18]}>
          <boxGeometry args={[0.3, 0.28, 0.12]} />
          <meshStandardMaterial color="#a65b42" roughness={0.88} />
        </mesh>
        <mesh castShadow position={[0.48, 0.52, -0.14]} rotation={[-0.2, 0, -0.15]}>
          <boxGeometry args={[0.3, 0.28, 0.12]} />
          <meshStandardMaterial color="#d4a359" roughness={0.88} />
        </mesh>
      </group>

      <group position={[1.35, 0, -1.15]} rotation={[0, -Math.PI * 0.42, 0]}>
        <mesh castShadow receiveShadow position={[0, 0.22, 0]}>
          <boxGeometry args={[0.88, 0.34, 0.84]} />
          <meshStandardMaterial color="#7d4a3b" roughness={0.92} />
        </mesh>
        <mesh castShadow receiveShadow position={[0, 0.56, -0.32]}>
          <boxGeometry args={[0.88, 0.52, 0.2]} />
          <meshStandardMaterial color="#6e3f32" roughness={0.92} />
        </mesh>
        <mesh castShadow position={[-0.36, 0.4, 0]}>
          <boxGeometry args={[0.16, 0.34, 0.82]} />
          <meshStandardMaterial color="#6e3f32" roughness={0.92} />
        </mesh>
        <mesh castShadow position={[0.36, 0.4, 0]}>
          <boxGeometry args={[0.16, 0.34, 0.82]} />
          <meshStandardMaterial color="#6e3f32" roughness={0.92} />
        </mesh>
      </group>

      <group position={[1.82, 0, -2.02]}>
        <mesh castShadow receiveShadow position={[0, 0.28, 0]}>
          <cylinderGeometry args={[0.24, 0.24, 0.56, 12]} />
          <meshStandardMaterial color="#593a25" roughness={0.8} />
        </mesh>
        <mesh castShadow position={[0, 0.68, 0]}>
          <cylinderGeometry args={[0.04, 0.07, 0.22, 10]} />
          <meshStandardMaterial color="#a88044" roughness={0.45} metalness={0.5} />
        </mesh>
        <mesh castShadow position={[0, 0.86, 0]}>
          <cylinderGeometry args={[0.12, 0.18, 0.22, 14]} />
          <meshStandardMaterial
            color={lampsOn ? '#ffe7b3' : '#d8cbb5'}
            emissive={lampsOn ? '#ff9d3b' : '#000000'}
            emissiveIntensity={lampsOn ? 1.15 : 0}
            roughness={0.5}
          />
        </mesh>
        {lampsOn && (
          <pointLight
            position={[0, 0.85, 0]}
            color="#ffaa4c"
            intensity={2.0}
            distance={5.5}
            decay={1.8}
          />
        )}
      </group>

      {/* --- ZONE 3: WOODLAND PORCH --- */}
      {[
        [5.42, 1.5, -3.2],
        [5.42, 1.5, 0.0],
        [5.42, 1.5, 2.95],
      ].map(([x, y, z], i) => (
        <mesh key={`porch-post-${i}`} castShadow position={[x, y, z]}>
          <boxGeometry args={[0.18, 3.0, 0.18]} />
          <meshStandardMaterial color="#4e321f" roughness={0.88} />
        </mesh>
      ))}
      <mesh castShadow position={[5.42, 2.98, -0.15]}>
        <boxGeometry args={[0.22, 0.2, 6.45]} />
        <meshStandardMaterial color="#4e321f" roughness={0.88} />
      </mesh>
      <mesh castShadow position={[3.88, 3.22, -0.15]} rotation={[0, 0, -0.14]}>
        <boxGeometry args={[3.4, 0.12, 6.6]} />
        <meshStandardMaterial color="#3c2a1f" roughness={0.92} />
      </mesh>

      <mesh castShadow position={[3.9, 0.45, -3.42]}>
        <boxGeometry args={[3.2, 0.08, 0.12]} />
        <meshStandardMaterial color="#593a24" roughness={0.86} />
      </mesh>
      <mesh castShadow position={[5.42, 0.45, -1.65]}>
        <boxGeometry args={[0.12, 0.08, 3.3]} />
        <meshStandardMaterial color="#593a24" roughness={0.86} />
      </mesh>

      <group position={[4.15, 2.66, 0.25]}>
        <mesh position={[0, 0.18, 0]}>
          <cylinderGeometry args={[0.015, 0.015, 0.36, 6]} />
          <meshStandardMaterial color="#2a2420" roughness={0.6} />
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
          lightIntensity={2.0}
          lightDistance={6.2}
          lightOffset={[0, -0.08, 0]}
        />
      </group>

      {[
        [4.8, 0, -2.6],
        [3.15, 0, -2.8],
      ].map(([x, y, z], i) => (
        <group key={`herb-box-${i}`} position={[x, y, z]}>
          <mesh castShadow receiveShadow position={[0, 0.2, 0]}>
            <boxGeometry args={[0.68, 0.38, 0.44]} />
            <meshStandardMaterial color="#5a3c26" roughness={0.88} />
          </mesh>
          <mesh castShadow position={[-0.14, 0.48, 0]}>
            <dodecahedronGeometry args={[0.18, 0]} />
            <meshStandardMaterial color="#4e6b4a" roughness={0.9} />
          </mesh>
          <mesh castShadow position={[0.14, 0.5, 0.04]}>
            <dodecahedronGeometry args={[0.17, 0]} />
            <meshStandardMaterial color="#67587d" roughness={0.9} />
          </mesh>
        </group>
      ))}

      <group position={[4.05, 0, 0.85]} rotation={[0, -Math.PI * 0.35, 0]}>
        <mesh castShadow receiveShadow position={[0, 0.28, 0]}>
          <boxGeometry args={[0.78, 0.1, 0.72]} />
          <meshStandardMaterial color="#6d4b33" roughness={0.88} />
        </mesh>
        <mesh castShadow position={[0, 0.62, -0.3]}>
          <boxGeometry args={[0.78, 0.62, 0.1]} />
          <meshStandardMaterial color="#6d4b33" roughness={0.88} />
        </mesh>
        <mesh castShadow position={[0, 0.36, 0.02]}>
          <boxGeometry args={[0.68, 0.08, 0.62]} />
          <meshStandardMaterial color="#8c4e3e" roughness={0.94} />
        </mesh>
        {[
          [-0.32, 0.14, -0.28],
          [0.32, 0.14, -0.28],
          [-0.32, 0.14, 0.28],
          [0.32, 0.14, 0.28],
        ].map(([x, y, z], i) => (
          <mesh key={i} castShadow position={[x, y, z]}>
            <cylinderGeometry args={[0.035, 0.03, 0.28, 8]} />
            <meshStandardMaterial color="#513624" roughness={0.88} />
          </mesh>
        ))}
      </group>
    </group>
  );
};
