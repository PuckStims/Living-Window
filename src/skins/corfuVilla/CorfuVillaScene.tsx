import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { SkinSceneProps } from '../types';

const TERRACOTTA_TONES = ['#c77452', '#bd6b49', '#cf7d5b', '#c2704e'];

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
      {/* Brass backplate */}
      <mesh castShadow position={[0, 0, 0]}>
        <cylinderGeometry args={[0.09, 0.09, 0.04, 12]} />
        <meshStandardMaterial color="#b98b4a" roughness={0.35} metalness={0.6} />
      </mesh>
      {/* Frosted glass shade */}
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
          intensity={2.4}
          distance={6.5}
          decay={1.8}
        />
      )}
    </group>
  );
}

function OliveTree({ position }: { position: [number, number, number] }) {
  const leafClusters: Array<{ pos: [number, number, number]; r: number; col: string }> = [
    { pos: [0, 1.38, 0], r: 0.34, col: '#7d926b' },
    { pos: [-0.22, 1.24, 0.12], r: 0.27, col: '#6f845e' },
    { pos: [0.24, 1.28, -0.08], r: 0.26, col: '#8aa078' },
    { pos: [0.06, 1.54, 0.14], r: 0.24, col: '#8fa67c' },
    { pos: [-0.1, 1.42, -0.2], r: 0.25, col: '#768b64' },
  ];

  return (
    <group position={position}>
      {/* Terracotta amphora pot */}
      <mesh castShadow receiveShadow position={[0, 0.28, 0]}>
        <cylinderGeometry args={[0.26, 0.18, 0.56, 14]} />
        <meshStandardMaterial color="#b86343" roughness={0.82} />
      </mesh>
      <mesh castShadow position={[0, 0.56, 0]}>
        <torusGeometry args={[0.25, 0.035, 8, 16]} />
        <meshStandardMaterial color="#c46d4c" roughness={0.8} />
      </mesh>
      {/* Soil */}
      <mesh position={[0, 0.53, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.23, 14]} />
        <meshStandardMaterial color="#4e3b2e" roughness={0.95} />
      </mesh>
      {/* Gnarled trunk */}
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
    </group>
  );
}

function BougainvilleaVine({ position }: { position: [number, number, number] }) {
  const blossoms: Array<[number, number, number, number, string]> = [
    [-0.9, 2.75, 0.14, 0.22, '#d82678'],
    [-0.65, 2.9, 0.18, 0.25, '#ea4190'],
    [-0.3, 3.02, 0.15, 0.24, '#d11f72'],
    [0.1, 3.08, 0.16, 0.23, '#ec4d98'],
    [0.52, 3.0, 0.14, 0.24, '#d82678'],
    [0.86, 2.84, 0.18, 0.22, '#e83c8d'],
    [1.04, 2.45, 0.16, 0.2, '#d82678'],
    [1.08, 2.05, 0.14, 0.17, '#ea4190'],
    [-1.02, 2.38, 0.15, 0.18, '#e33586'],
    [-1.05, 1.98, 0.12, 0.15, '#c91b6b'],
  ];
  const leaves: Array<[number, number, number, number]> = [
    [-0.8, 2.82, 0.08, 0.2],
    [-0.45, 2.96, 0.1, 0.22],
    [0.0, 3.04, 0.08, 0.21],
    [0.38, 3.0, 0.1, 0.22],
    [0.75, 2.86, 0.1, 0.2],
    [1.0, 2.28, 0.1, 0.17],
    [-0.98, 2.2, 0.1, 0.16],
  ];

  return (
    <group position={position}>
      {leaves.map(([x, y, z, r], i) => (
        <mesh key={`leaf-${i}`} castShadow position={[x, y, z]}>
          <dodecahedronGeometry args={[r, 0]} />
          <meshStandardMaterial color="#31683a" roughness={0.85} />
        </mesh>
      ))}
      {blossoms.map(([x, y, z, r, col], i) => (
        <mesh key={`blossom-${i}`} castShadow position={[x, y, z]}>
          <dodecahedronGeometry args={[r, 0]} />
          <meshStandardMaterial color={col} roughness={0.68} />
        </mesh>
      ))}
    </group>
  );
}

function IonianSea({ nightFactor }: { nightFactor: number }) {
  const seaRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (seaRef.current) {
      const t = clock.getElapsedTime();
      seaRef.current.position.y = -1.75 + Math.sin(t * 0.8) * 0.035;
    }
  });

  const seaColor = nightFactor > 0.5 ? '#12294a' : '#1b6ca8';
  const emissive = nightFactor > 0.5 ? '#081426' : '#092d4a';

  return (
    <group>
      {/* Sunlit Sapphire Ionian Sea */}
      <mesh
        ref={seaRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -1.75, -18]}
        receiveShadow
      >
        <planeGeometry args={[80, 32]} />
        <meshStandardMaterial
          color={seaColor}
          emissive={emissive}
          emissiveIntensity={0.35}
          roughness={0.22}
          metalness={0.32}
        />
      </mesh>
      {/* Distant Greek headland silhouette */}
      <mesh position={[-7, -1.4, -22]} rotation={[0, 0.3, 0]}>
        <coneGeometry args={[4.5, 2.2, 7]} />
        <meshStandardMaterial
          color={nightFactor > 0.5 ? '#1d273b' : '#586f7c'}
          roughness={0.9}
        />
      </mesh>
      <mesh position={[9.5, -1.45, -24]} rotation={[0, -0.4, 0]}>
        <coneGeometry args={[5.5, 2.0, 6]} />
        <meshStandardMaterial
          color={nightFactor > 0.5 ? '#192234' : '#657a85'}
          roughness={0.9}
        />
      </mesh>
    </group>
  );
}

function VillaTelevision({ active }: { active: boolean }) {
  const lightRef = useRef<THREE.PointLight>(null);
  const screenMatRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(({ clock }) => {
    if (!active) return;
    const t = clock.getElapsedTime();
    const flicker =
      0.85 +
      Math.sin(t * 7.3) * 0.1 +
      Math.sin(t * 17.1) * 0.06 +
      Math.cos(t * 3.1) * 0.08;
    if (lightRef.current) {
      lightRef.current.intensity = 1.65 * flicker;
    }
    if (screenMatRef.current) {
      screenMatRef.current.emissiveIntensity = 1.25 * flicker;
    }
  });

  return (
    <group position={[2.35, 0, -3.02]}>
      {/* Olive-wood media console */}
      <mesh castShadow receiveShadow position={[0, 0.28, 0]}>
        <boxGeometry args={[1.45, 0.5, 0.5]} />
        <meshStandardMaterial color="#8f6343" roughness={0.78} />
      </mesh>
      {/* Legs */}
      {[
        [-0.62, 0.06, -0.18],
        [0.62, 0.06, -0.18],
        [-0.62, 0.06, 0.18],
        [0.62, 0.06, 0.18],
      ].map(([x, y, z], i) => (
        <mesh key={i} castShadow position={[x, y, z]}>
          <cylinderGeometry args={[0.03, 0.025, 0.12, 8]} />
          <meshStandardMaterial color="#5f412c" roughness={0.8} />
        </mesh>
      ))}
      {/* TV Frame */}
      <mesh castShadow position={[0, 0.88, -0.02]}>
        <boxGeometry args={[1.18, 0.68, 0.08]} />
        <meshStandardMaterial color="#2c2d34" roughness={0.5} />
      </mesh>
      {/* TV Screen */}
      <mesh position={[0, 0.88, 0.026]}>
        <planeGeometry args={[1.06, 0.58]} />
        <meshStandardMaterial
          ref={screenMatRef}
          color={active ? '#cce8ff' : '#181c24'}
          emissive={active ? '#8ec8ff' : '#000000'}
          emissiveIntensity={active ? 1.2 : 0}
          roughness={0.25}
        />
      </mesh>
      {active && (
        <pointLight
          ref={lightRef}
          position={[0, 0.9, 0.55]}
          color="#a8d8ff"
          intensity={1.6}
          distance={4.8}
          decay={1.9}
        />
      )}
    </group>
  );
}

export const CorfuVillaScene: React.FC<SkinSceneProps> = ({
  lampsOn,
  nightFactor,
  residentState,
}) => {
  const tiles = useMemo(() => {
    const items: Array<{ x: number; z: number; color: string }> = [];
    for (let ix = 0; ix < 7; ix++) {
      for (let iz = 0; iz < 7; iz++) {
        const color = TERRACOTTA_TONES[(ix * 3 + iz * 5) % TERRACOTTA_TONES.length];
        items.push({ x: -3 + ix, z: -3 + iz, color });
      }
    }
    return items;
  }, []);

  const tvActive = residentState === 'WATCH_TV';

  return (
    <group>
      {/* Cliffside Limestone Foundation Slab */}
      <mesh receiveShadow castShadow position={[0, -0.26, 0]}>
        <boxGeometry args={[7.4, 0.52, 7.4]} />
        <meshStandardMaterial color="#d8cfc0" roughness={0.92} />
      </mesh>
      {/* Cliff rock drop beneath */}
      <mesh receiveShadow position={[-0.2, -1.05, -0.4]}>
        <boxGeometry args={[8.4, 1.1, 8.6]} />
        <meshStandardMaterial color="#bcae9a" roughness={0.95} />
      </mesh>

      {/* Terracotta Tile Floor */}
      {tiles.map((t, i) => (
        <mesh
          key={i}
          receiveShadow
          position={[t.x, 0.005, t.z]}
        >
          <boxGeometry args={[0.96, 0.02, 0.96]} />
          <meshStandardMaterial color={t.color} roughness={0.82} />
        </mesh>
      ))}

      {/* Back-Left Wall (-X) — Whitewashed Stucco */}
      <mesh castShadow receiveShadow position={[-3.55, 1.8, 0]}>
        <boxGeometry args={[0.28, 3.6, 7.36]} />
        <meshStandardMaterial color="#f4ede2" roughness={0.9} />
      </mesh>
      {/* Terracotta baseboard on -X */}
      <mesh receiveShadow position={[-3.39, 0.08, 0]}>
        <boxGeometry args={[0.05, 0.16, 7.05]} />
        <meshStandardMaterial color="#b76646" roughness={0.85} />
      </mesh>

      {/* Back-Right Wall (-Z) with Real Arched Terrace Opening at x = 0.2 */}
      {/* Left wall section (-3.6 to -0.8) */}
      <mesh castShadow receiveShadow position={[-2.2, 1.8, -3.55]}>
        <boxGeometry args={[2.8, 3.6, 0.28]} />
        <meshStandardMaterial color="#f4ede2" roughness={0.9} />
      </mesh>
      {/* Right wall section (+1.2 to +3.6) */}
      <mesh castShadow receiveShadow position={[2.42, 1.8, -3.55]}>
        <boxGeometry args={[2.44, 3.6, 0.28]} />
        <meshStandardMaterial color="#f4ede2" roughness={0.9} />
      </mesh>
      {/* Arch header above doorway (x = -0.8 to +1.2, y = 2.65 to 3.6) */}
      <mesh castShadow receiveShadow position={[0.2, 3.18, -3.55]}>
        <boxGeometry args={[2.0, 0.84, 0.28]} />
        <meshStandardMaterial color="#f4ede2" roughness={0.9} />
      </mesh>
      {/* Rounded arch spandrels */}
      <mesh castShadow position={[-0.58, 2.58, -3.55]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[0.45, 0.45, 0.29]} />
        <meshStandardMaterial color="#f4ede2" roughness={0.9} />
      </mesh>
      <mesh castShadow position={[0.98, 2.58, -3.55]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[0.45, 0.45, 0.29]} />
        <meshStandardMaterial color="#f4ede2" roughness={0.9} />
      </mesh>
      {/* Warm wood door frame trim */}
      <mesh castShadow position={[-0.78, 1.35, -3.55]}>
        <boxGeometry args={[0.08, 2.7, 0.32]} />
        <meshStandardMaterial color="#875d3f" roughness={0.78} />
      </mesh>
      <mesh castShadow position={[1.18, 1.35, -3.55]}>
        <boxGeometry args={[0.08, 2.7, 0.32]} />
        <meshStandardMaterial color="#875d3f" roughness={0.78} />
      </mesh>

      {/* Exterior Cliffside Terrace Balcony outside -Z */}
      <mesh receiveShadow castShadow position={[0.2, -0.14, -4.65]}>
        <boxGeometry args={[5.2, 0.28, 2.0]} />
        <meshStandardMaterial color="#dfd4c4" roughness={0.88} />
      </mesh>
      {/* Low limestone terrace balustrade */}
      <mesh castShadow receiveShadow position={[0.2, 0.35, -5.56]}>
        <boxGeometry args={[5.2, 0.7, 0.18]} />
        <meshStandardMaterial color="#efe8dc" roughness={0.9} />
      </mesh>
      <mesh castShadow receiveShadow position={[-2.31, 0.35, -4.65]}>
        <boxGeometry args={[0.18, 0.7, 1.85]} />
        <meshStandardMaterial color="#efe8dc" roughness={0.9} />
      </mesh>
      <mesh castShadow receiveShadow position={[2.71, 0.35, -4.65]}>
        <boxGeometry args={[0.18, 0.7, 1.85]} />
        <meshStandardMaterial color="#efe8dc" roughness={0.9} />
      </mesh>

      {/* Trailing Magenta Bougainvillea over the arch */}
      <BougainvilleaVine position={[0.2, -0.05, -3.45]} />
      <BougainvilleaVine position={[0.2, -2.05, -5.45]} />

      {/* Potted Olive Tree on terrace/corner */}
      <OliveTree position={[-1.55, 0, -4.55]} />
      {/* Smaller indoor terracotta planter near arch */}
      <OliveTree position={[-1.25, 0, -2.75]} />

      {/* Ionian Sea Horizon */}
      <IonianSea nightFactor={nightFactor} />

      {/* Warm Evening Wall Sconces */}
      <WallSconce position={[-3.38, 2.15, -0.1]} rotationY={Math.PI / 2} on={lampsOn} />
      <WallSconce position={[2.35, 2.15, -3.38]} rotationY={0} on={lampsOn} />
      <WallSconce position={[-3.38, 2.15, 2.05]} rotationY={Math.PI / 2} on={lampsOn} />

      {/* Kitchen Stove (-X wall, z = -2.55) */}
      <group position={[-2.95, 0, -2.55]}>
        <mesh castShadow receiveShadow position={[0, 0.44, 0]}>
          <boxGeometry args={[0.85, 0.88, 0.96]} />
          <meshStandardMaterial color="#e8e2d7" roughness={0.75} />
        </mesh>
        {/* Stovetop */}
        <mesh position={[0, 0.89, 0]}>
          <boxGeometry args={[0.8, 0.04, 0.9]} />
          <meshStandardMaterial color="#363940" roughness={0.5} />
        </mesh>
        {/* Burners */}
        <mesh position={[0.1, 0.92, -0.18]}>
          <cylinderGeometry args={[0.13, 0.13, 0.02, 16]} />
          <meshStandardMaterial color="#1f2126" roughness={0.6} />
        </mesh>
        <mesh position={[-0.08, 0.92, 0.2]}>
          <cylinderGeometry args={[0.15, 0.15, 0.02, 16]} />
          <meshStandardMaterial color="#1f2126" roughness={0.6} />
        </mesh>
        {/* Copper cooking pot */}
        <mesh castShadow position={[0.1, 1.03, -0.18]}>
          <cylinderGeometry args={[0.14, 0.13, 0.2, 14]} />
          <meshStandardMaterial color="#c97442" roughness={0.35} metalness={0.55} />
        </mesh>
      </group>

      {/* Rustic Kitchen Counter (-X wall, z = -1.25) */}
      <group position={[-2.95, 0, -1.25]}>
        <mesh castShadow receiveShadow position={[0, 0.42, 0]}>
          <boxGeometry args={[0.84, 0.84, 1.38]} />
          <meshStandardMaterial color="#d8c3a5" roughness={0.85} />
        </mesh>
        {/* Butcher-block wood countertop */}
        <mesh castShadow receiveShadow position={[0.02, 0.87, 0]}>
          <boxGeometry args={[0.9, 0.07, 1.44]} />
          <meshStandardMaterial color="#9c6b45" roughness={0.72} />
        </mesh>
        {/* Ceramic kettle & mug */}
        <mesh castShadow position={[0.06, 0.99, -0.25]}>
          <cylinderGeometry args={[0.1, 0.13, 0.18, 12]} />
          <meshStandardMaterial color="#3c7a89" roughness={0.35} />
        </mesh>
        <mesh castShadow position={[0.12, 0.96, 0.22]}>
          <cylinderGeometry args={[0.055, 0.05, 0.11, 12]} />
          <meshStandardMaterial color="#f5efe6" roughness={0.4} />
        </mesh>
        {/* Olive oil bottle */}
        <mesh castShadow position={[-0.14, 1.02, 0.42]}>
          <cylinderGeometry args={[0.04, 0.06, 0.22, 10]} />
          <meshStandardMaterial color="#6e8c45" roughness={0.25} />
        </mesh>
      </group>

      {/* Woven Living Rug in center */}
      <mesh receiveShadow position={[0.6, 0.02, 0.15]}>
        <boxGeometry args={[3.4, 0.025, 2.8]} />
        <meshStandardMaterial color="#e6dac8" roughness={0.95} />
      </mesh>
      <mesh receiveShadow position={[0.6, 0.025, 0.15]}>
        <boxGeometry args={[2.9, 0.026, 2.3]} />
        <meshStandardMaterial color="#d5b895" roughness={0.95} />
      </mesh>

      {/* Cozy Bed (-X wall, z = 2.05) */}
      <group position={[-2.28, 0, 2.05]}>
        {/* Wooden bed frame */}
        <mesh castShadow receiveShadow position={[0, 0.22, 0]}>
          <boxGeometry args={[2.1, 0.3, 1.45]} />
          <meshStandardMaterial color="#8c5f3f" roughness={0.78} />
        </mesh>
        {/* Headboard */}
        <mesh castShadow receiveShadow position={[-0.98, 0.56, 0]}>
          <boxGeometry args={[0.12, 0.85, 1.45]} />
          <meshStandardMaterial color="#7a5134" roughness={0.78} />
        </mesh>
        {/* Crisp white linen mattress */}
        <mesh castShadow receiveShadow position={[0.04, 0.42, 0]}>
          <boxGeometry args={[1.92, 0.22, 1.32]} />
          <meshStandardMaterial color="#f5f0e8" roughness={0.9} />
        </mesh>
        {/* Terracotta folded throw blanket */}
        <mesh castShadow receiveShadow position={[0.42, 0.45, 0]}>
          <boxGeometry args={[1.18, 0.24, 1.35]} />
          <meshStandardMaterial color="#cc7351" roughness={0.92} />
        </mesh>
        {/* Pillows */}
        <mesh castShadow position={[-0.72, 0.57, -0.32]}>
          <boxGeometry args={[0.36, 0.14, 0.48]} />
          <meshStandardMaterial color="#fbf7f0" roughness={0.85} />
        </mesh>
        <mesh castShadow position={[-0.72, 0.57, 0.32]}>
          <boxGeometry args={[0.36, 0.14, 0.48]} />
          <meshStandardMaterial color="#fbf7f0" roughness={0.85} />
        </mesh>
      </group>

      {/* Dining Table & Chair (center-front, x = 0.2, z = 1.45) */}
      <group position={[0.2, 0, 1.45]}>
        <mesh castShadow receiveShadow position={[0, 0.72, 0]}>
          <cylinderGeometry args={[0.58, 0.58, 0.06, 20]} />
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
        {/* Ceramic fruit bowl on table */}
        <mesh castShadow position={[0.08, 0.79, -0.1]}>
          <cylinderGeometry args={[0.14, 0.08, 0.08, 12]} />
          <meshStandardMaterial color="#457b9d" roughness={0.35} />
        </mesh>
        {/* Dining chair at z = +0.62 relative to table */}
        <group position={[0, 0, 0.65]}>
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

      {/* Cozy TV & Warm Linen Couch (x = 2.35) */}
      <VillaTelevision active={tvActive} />
      <group position={[2.35, 0, -1.05]}>
        {/* Linen couch base */}
        <mesh castShadow receiveShadow position={[0, 0.22, 0]}>
          <boxGeometry args={[1.65, 0.36, 0.84]} />
          <meshStandardMaterial color="#e8dfd1" roughness={0.9} />
        </mesh>
        {/* Backrest */}
        <mesh castShadow receiveShadow position={[0, 0.56, 0.32]}>
          <boxGeometry args={[1.65, 0.55, 0.2]} />
          <meshStandardMaterial color="#dfd4c4" roughness={0.9} />
        </mesh>
        {/* Armrests */}
        <mesh castShadow position={[-0.75, 0.42, 0]}>
          <boxGeometry args={[0.18, 0.38, 0.84]} />
          <meshStandardMaterial color="#dfd4c4" roughness={0.9} />
        </mesh>
        <mesh castShadow position={[0.75, 0.42, 0]}>
          <boxGeometry args={[0.18, 0.38, 0.84]} />
          <meshStandardMaterial color="#dfd4c4" roughness={0.9} />
        </mesh>
        {/* Aegean blue accent pillows */}
        <mesh castShadow position={[-0.5, 0.52, 0.14]} rotation={[0.2, 0, 0.18]}>
          <boxGeometry args={[0.3, 0.28, 0.12]} />
          <meshStandardMaterial color="#4b86b4" roughness={0.85} />
        </mesh>
        <mesh castShadow position={[0.5, 0.52, 0.14]} rotation={[0.2, 0, -0.15]}>
          <boxGeometry args={[0.3, 0.28, 0.12]} />
          <meshStandardMaterial color="#d47250" roughness={0.85} />
        </mesh>
      </group>

      {/* Reading Armchair & Side Table (x = 2.25, z = 1.65) */}
      <group position={[2.25, 0, 1.65]} rotation={[0, -Math.PI * 0.35, 0]}>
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

      {/* Side Reading Lamp & Book Stack next to Armchair */}
      <group position={[2.95, 0, 0.72]}>
        <mesh castShadow receiveShadow position={[0, 0.28, 0]}>
          <cylinderGeometry args={[0.26, 0.26, 0.56, 14]} />
          <meshStandardMaterial color="#9a6b46" roughness={0.75} />
        </mesh>
        <mesh castShadow position={[-0.04, 0.62, 0.05]}>
          <boxGeometry args={[0.2, 0.08, 0.26]} />
          <meshStandardMaterial color="#4a7c8c" roughness={0.7} />
        </mesh>
        {/* Warm table lamp */}
        <mesh castShadow position={[0.04, 0.68, -0.04]}>
          <cylinderGeometry args={[0.04, 0.07, 0.22, 10]} />
          <meshStandardMaterial color="#c89b6e" roughness={0.5} />
        </mesh>
        <mesh castShadow position={[0.04, 0.86, -0.04]}>
          <cylinderGeometry args={[0.12, 0.19, 0.22, 14]} />
          <meshStandardMaterial
            color={lampsOn ? '#fff0cf' : '#ebe3d5'}
            emissive={lampsOn ? '#ff9d3b' : '#000000'}
            emissiveIntensity={lampsOn ? 1.1 : 0}
            roughness={0.5}
          />
        </mesh>
        {lampsOn && (
          <pointLight
            position={[0.04, 0.85, -0.04]}
            color="#ffab4e"
            intensity={2.2}
            distance={5.5}
            decay={1.8}
          />
        )}
      </group>
    </group>
  );
};
