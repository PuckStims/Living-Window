import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { SkinSceneProps } from '../types';

function PineTree({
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
      {/* Twine string */}
      <mesh position={[0, 0.14, 0]}>
        <cylinderGeometry args={[0.008, 0.008, 0.28, 6]} />
        <meshStandardMaterial color="#c4a77d" roughness={0.9} />
      </mesh>
      {/* Tied knot */}
      <mesh position={[0, 0.01, 0]}>
        <cylinderGeometry args={[0.032, 0.032, 0.035, 8]} />
        <meshStandardMaterial color="#b59467" roughness={0.9} />
      </mesh>
      {/* Dried herb sprigs hanging down */}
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
}: {
  position: [number, number, number];
  height?: number;
  lit: boolean;
}) {
  const flameRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!lit || !flameRef.current) return;
    const t = clock.getElapsedTime();
    const s = 0.92 + Math.sin(t * 9.5 + position[0] * 10) * 0.12;
    flameRef.current.scale.set(s, 0.9 + Math.cos(t * 11) * 0.15, s);
  });

  return (
    <group position={position}>
      <mesh castShadow position={[0, height / 2, 0]}>
        <cylinderGeometry args={[0.04, 0.044, height, 10]} />
        <meshStandardMaterial color="#1b1a20" roughness={0.65} />
      </mesh>
      {lit && (
        <mesh ref={flameRef} position={[0, height + 0.045, 0]}>
          <coneGeometry args={[0.018, 0.07, 8]} />
          <meshStandardMaterial
            color="#ffd873"
            emissive="#ff9924"
            emissiveIntensity={2.5}
            roughness={0.2}
          />
        </mesh>
      )}
    </group>
  );
}

function WoodstoveHearth({ position }: { position: [number, number, number] }) {
  const fireLightRef = useRef<THREE.PointLight>(null);
  const flame1Ref = useRef<THREE.Mesh>(null);
  const flame2Ref = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const pulse =
      0.88 +
      Math.sin(t * 8.4) * 0.12 +
      Math.cos(t * 14.2) * 0.07;
    if (fireLightRef.current) {
      fireLightRef.current.intensity = 2.6 * pulse;
    }
    if (flame1Ref.current) {
      flame1Ref.current.scale.y = 0.85 + Math.sin(t * 10.5) * 0.22;
    }
    if (flame2Ref.current) {
      flame2Ref.current.scale.y = 0.85 + Math.cos(t * 12.1) * 0.2;
    }
  });

  return (
    <group position={position}>
      {/* Stone hearth pad */}
      <mesh receiveShadow castShadow position={[0.1, 0.05, 0]}>
        <boxGeometry args={[1.05, 0.1, 1.35]} />
        <meshStandardMaterial color="#595a5e" roughness={0.94} />
      </mesh>
      {/* Stone backing & mantle */}
      <mesh receiveShadow castShadow position={[-0.3, 1.15, 0]}>
        <boxGeometry args={[0.32, 2.2, 1.25]} />
        <meshStandardMaterial color="#67676b" roughness={0.92} />
      </mesh>
      {/* Cast-iron woodstove body */}
      <mesh castShadow receiveShadow position={[0.08, 0.5, 0]}>
        <boxGeometry args={[0.58, 0.68, 0.64]} />
        <meshStandardMaterial color="#25262b" roughness={0.62} metalness={0.45} />
      </mesh>
      {/* Stove pipe chimney */}
      <mesh castShadow position={[-0.02, 1.85, 0]}>
        <cylinderGeometry args={[0.1, 0.1, 2.2, 12]} />
        <meshStandardMaterial color="#232429" roughness={0.55} metalness={0.5} />
      </mesh>
      {/* Glowing firebox window */}
      <mesh position={[0.38, 0.48, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[0.36, 0.28]} />
        <meshStandardMaterial
          color="#ff9933"
          emissive="#ff5e14"
          emissiveIntensity={1.6}
          roughness={0.3}
        />
      </mesh>
      {/* Flickering flames inside */}
      <mesh ref={flame1Ref} position={[0.33, 0.46, -0.06]}>
        <coneGeometry args={[0.06, 0.18, 6]} />
        <meshStandardMaterial
          color="#ffd166"
          emissive="#ff8811"
          emissiveIntensity={2.4}
        />
      </mesh>
      <mesh ref={flame2Ref} position={[0.33, 0.45, 0.07]}>
        <coneGeometry args={[0.05, 0.15, 6]} />
        <meshStandardMaterial
          color="#ffb703"
          emissive="#ff6d00"
          emissiveIntensity={2.2}
        />
      </mesh>
      {/* Stacked split firewood beside stove */}
      {[
        [0.05, 0.16, 0.48],
        [0.18, 0.16, 0.48],
        [0.11, 0.26, 0.48],
      ].map(([x, y, z], i) => (
        <mesh
          key={i}
          castShadow
          position={[x, y, z]}
          rotation={[0, 0, Math.PI / 2]}
        >
          <cylinderGeometry args={[0.06, 0.06, 0.36, 7]} />
          <meshStandardMaterial color="#704a2d" roughness={0.9} />
        </mesh>
      ))}
      <pointLight
        ref={fireLightRef}
        position={[0.62, 0.55, 0]}
        color="#ff8a34"
        intensity={2.4}
        distance={6.2}
        decay={1.8}
      />
    </group>
  );
}

function HekateAltarAndShelf({ lit }: { lit: boolean }) {
  return (
    <group position={[-1.9, 0, -3.28]}>
      {/* Wooden altar sideboard / shelf */}
      <mesh castShadow receiveShadow position={[0, 0.52, 0.22]}>
        <boxGeometry args={[1.38, 1.04, 0.48]} />
        <meshStandardMaterial color="#4c3222" roughness={0.82} />
      </mesh>
      {/* Dark slate altar cloth runner */}
      <mesh position={[0, 1.05, 0.22]}>
        <boxGeometry args={[0.85, 0.02, 0.44]} />
        <meshStandardMaterial color="#2a2233" roughness={0.92} />
      </mesh>

      {/* Black Pillar Candles */}
      <BlackPillarCandle position={[-0.36, 1.06, 0.18]} height={0.26} lit={lit} />
      <BlackPillarCandle position={[-0.23, 1.06, 0.26]} height={0.18} lit={lit} />
      <BlackPillarCandle position={[0.35, 1.06, 0.18]} height={0.24} lit={lit} />
      {lit && (
        <pointLight
          position={[0, 1.48, 0.42]}
          color="#ffaa4f"
          intensity={1.7}
          distance={4.8}
          decay={1.9}
        />
      )}

      {/* Three Brass Keys on wooden stand / dish */}
      <mesh position={[0, 1.08, 0.24]}>
        <cylinderGeometry args={[0.11, 0.09, 0.03, 12]} />
        <meshStandardMaterial color="#c99b42" roughness={0.35} metalness={0.65} />
      </mesh>
      {[-0.04, 0, 0.04].map((kx, i) => (
        <group
          key={i}
          position={[kx, 1.1, 0.24]}
          rotation={[Math.PI / 2, 0, (i - 1) * 0.35]}
        >
          <mesh>
            <torusGeometry args={[0.024, 0.007, 6, 10]} />
            <meshStandardMaterial color="#d9ae4c" roughness={0.3} metalness={0.75} />
          </mesh>
          <mesh position={[0, -0.05, 0]}>
            <cylinderGeometry args={[0.006, 0.006, 0.075, 6]} />
            <meshStandardMaterial color="#d9ae4c" roughness={0.3} metalness={0.75} />
          </mesh>
        </group>
      ))}

      {/* Apothecary Jars (amber, emerald, cobalt) */}
      {[
        { pos: [0.54, 1.15, 0.2] as [number, number, number], col: '#a85a1c', h: 0.18 },
        { pos: [0.44, 1.12, 0.3] as [number, number, number], col: '#28664e', h: 0.13 },
        { pos: [-0.52, 1.14, 0.25] as [number, number, number], col: '#294c80', h: 0.16 },
      ].map((jar, idx) => (
        <group key={idx} position={jar.pos}>
          <mesh castShadow>
            <cylinderGeometry args={[0.042, 0.045, jar.h, 10]} />
            <meshStandardMaterial
              color={jar.col}
              roughness={0.22}
              metalness={0.1}
              transparent
              opacity={0.86}
            />
          </mesh>
          {/* Cork */}
          <mesh position={[0, jar.h / 2 + 0.02, 0]}>
            <cylinderGeometry args={[0.026, 0.022, 0.04, 8]} />
            <meshStandardMaterial color="#b3885c" roughness={0.9} />
          </mesh>
        </group>
      ))}

      {/* Subtle Triple-Moon Brass Wall Emblem mounted above shelf */}
      <group position={[0, 1.95, -0.02]}>
        {/* Full Moon center */}
        <mesh>
          <cylinderGeometry args={[0.14, 0.14, 0.025, 20]} />
          <meshStandardMaterial
            color="#d8af57"
            roughness={0.32}
            metalness={0.72}
          />
        </mesh>
        {/* Waxing & waning crescent rings flanking */}
        <mesh position={[-0.26, 0, 0]} rotation={[0, 0, Math.PI * 0.68]}>
          <torusGeometry args={[0.11, 0.022, 8, 16, Math.PI * 1.15]} />
          <meshStandardMaterial color="#d8af57" roughness={0.32} metalness={0.72} />
        </mesh>
        <mesh position={[0.26, 0, 0]} rotation={[0, 0, -Math.PI * 0.83]}>
          <torusGeometry args={[0.11, 0.022, 8, 16, Math.PI * 1.15]} />
          <meshStandardMaterial color="#d8af57" roughness={0.32} metalness={0.72} />
        </mesh>
      </group>
    </group>
  );
}

function CabinTelevision({ active }: { active: boolean }) {
  const lightRef = useRef<THREE.PointLight>(null);
  const screenMatRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(({ clock }) => {
    if (!active) return;
    const t = clock.getElapsedTime();
    const flicker =
      0.86 +
      Math.sin(t * 6.9) * 0.09 +
      Math.sin(t * 15.7) * 0.07 +
      Math.cos(t * 3.4) * 0.06;
    if (lightRef.current) {
      lightRef.current.intensity = 1.7 * flicker;
    }
    if (screenMatRef.current) {
      screenMatRef.current.emissiveIntensity = 1.25 * flicker;
    }
  });

  return (
    <group position={[2.35, 0, -3.02]}>
      <mesh castShadow receiveShadow position={[0, 0.28, 0]}>
        <boxGeometry args={[1.4, 0.52, 0.48]} />
        <meshStandardMaterial color="#583a27" roughness={0.82} />
      </mesh>
      <mesh castShadow position={[0, 0.88, -0.02]}>
        <boxGeometry args={[1.16, 0.66, 0.08]} />
        <meshStandardMaterial color="#252429" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.88, 0.025]}>
        <planeGeometry args={[1.04, 0.56]} />
        <meshStandardMaterial
          ref={screenMatRef}
          color={active ? '#cce8ff' : '#16181f'}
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
          intensity={1.65}
          distance={4.8}
          decay={1.9}
        />
      )}
    </group>
  );
}

export const HekateCabinScene: React.FC<SkinSceneProps> = ({
  lampsOn,
  residentState,
}) => {
  const planks = useMemo(() => {
    const items: Array<{ z: number; color: string }> = [];
    const tones = ['#7c5539', '#734d33', '#845b3e', '#6d482f'];
    for (let i = 0; i < 14; i++) {
      items.push({ z: -3.25 + i * 0.5, color: tones[i % tones.length] });
    }
    return items;
  }, []);

  const tvActive = residentState === 'WATCH_TV';

  return (
    <group>
      {/* Grounded Mossy Stone & Timber Foundation (no chicken legs!) */}
      <mesh receiveShadow castShadow position={[0, -0.28, 0]}>
        <boxGeometry args={[7.45, 0.56, 7.45]} />
        <meshStandardMaterial color="#585a57" roughness={0.95} />
      </mesh>
      {/* Woodland Forest Mossy Earth Base */}
      <mesh receiveShadow position={[0, -0.72, -3.5]}>
        <boxGeometry args={[28, 0.36, 26]} />
        <meshStandardMaterial color="#2c4028" roughness={0.98} />
      </mesh>

      {/* Wide-Plank Oak Cabin Floor */}
      {planks.map((p, i) => (
        <mesh key={i} receiveShadow position={[0, 0.005, p.z]}>
          <boxGeometry args={[6.96, 0.02, 0.48]} />
          <meshStandardMaterial color={p.color} roughness={0.82} />
        </mesh>
      ))}

      {/* Back-Left Wall (-X) — Handcrafted Timber Planks & Logs */}
      <mesh castShadow receiveShadow position={[-3.55, 1.8, 0]}>
        <boxGeometry args={[0.28, 3.6, 7.36]} />
        <meshStandardMaterial color="#603e27" roughness={0.86} />
      </mesh>
      {/* Vertical Timber Framing Posts */}
      {[-3.45, -1.2, 1.2, 3.45].map((z, i) => (
        <mesh key={`post-x-${i}`} castShadow position={[-3.4, 1.8, z]}>
          <boxGeometry args={[0.16, 3.62, 0.22]} />
          <meshStandardMaterial color="#482d1c" roughness={0.88} />
        </mesh>
      ))}

      {/* Back-Right Wall (-Z) with Wide Paned Picture Window at x = 0.2 */}
      {/* Left wall section (-3.6 to -0.95) */}
      <mesh castShadow receiveShadow position={[-2.28, 1.8, -3.55]}>
        <boxGeometry args={[2.65, 3.6, 0.28]} />
        <meshStandardMaterial color="#603e27" roughness={0.86} />
      </mesh>
      {/* Right wall section (+1.35 to +3.6) */}
      <mesh castShadow receiveShadow position={[2.48, 1.8, -3.55]}>
        <boxGeometry args={[2.28, 3.6, 0.28]} />
        <meshStandardMaterial color="#603e27" roughness={0.86} />
      </mesh>
      {/* Below window sill */}
      <mesh castShadow receiveShadow position={[0.2, 0.48, -3.55]}>
        <boxGeometry args={[2.3, 0.96, 0.28]} />
        <meshStandardMaterial color="#603e27" roughness={0.86} />
      </mesh>
      {/* Above window header */}
      <mesh castShadow receiveShadow position={[0.2, 3.16, -3.55]}>
        <boxGeometry args={[2.3, 0.88, 0.28]} />
        <meshStandardMaterial color="#603e27" roughness={0.86} />
      </mesh>
      {/* Timber window mullions & sill */}
      <mesh castShadow position={[0.2, 0.98, -3.52]}>
        <boxGeometry args={[2.42, 0.08, 0.36]} />
        <meshStandardMaterial color="#452a19" roughness={0.85} />
      </mesh>
      <mesh castShadow position={[0.2, 1.86, -3.55]}>
        <boxGeometry args={[0.07, 1.78, 0.14]} />
        <meshStandardMaterial color="#452a19" roughness={0.85} />
      </mesh>
      <mesh castShadow position={[0.2, 1.86, -3.55]}>
        <boxGeometry args={[2.3, 0.06, 0.14]} />
        <meshStandardMaterial color="#452a19" roughness={0.85} />
      </mesh>

      {/* Overhead Exposed Ceiling Rafters (cutaway framing along back walls) */}
      {[-2.4, -0.8, 0.8, 2.4].map((x, i) => (
        <mesh key={`rafter-${i}`} castShadow position={[x, 3.48, -2.55]}>
          <boxGeometry args={[0.14, 0.18, 2.1]} />
          <meshStandardMaterial color="#472c1b" roughness={0.88} />
        </mesh>
      ))}
      <mesh castShadow position={[0, 3.55, -3.4]}>
        <boxGeometry args={[7.1, 0.2, 0.22]} />
        <meshStandardMaterial color="#472c1b" roughness={0.88} />
      </mesh>

      {/* Hanging Dried Herb Bundles from Ceiling Rafters */}
      <DriedHerbBundle position={[-2.4, 3.24, -1.85]} color="#6f5a87" />
      <DriedHerbBundle position={[-0.8, 3.24, -1.72]} color="#5e7350" />
      <DriedHerbBundle position={[0.8, 3.24, -1.82]} color="#7f6b4b" />
      <DriedHerbBundle position={[2.4, 3.24, -1.78]} color="#6b5782" />

      {/* Grounded Forest Porch Deck outside -Z window */}
      <mesh receiveShadow castShadow position={[0.2, -0.18, -4.45]}>
        <boxGeometry args={[4.4, 0.32, 1.6]} />
        <meshStandardMaterial color="#67462d" roughness={0.88} />
      </mesh>

      {/* Exterior Evergreen Pines (Olympic Peninsula forest) */}
      <PineTree position={[-4.5, -0.55, -6.5]} scale={1.25} shade="#234330" />
      <PineTree position={[-2.1, -0.55, -7.8]} scale={1.45} shade="#1e3b29" />
      <PineTree position={[0.8, -0.55, -8.5]} scale={1.35} shade="#284c36" />
      <PineTree position={[3.6, -0.55, -7.2]} scale={1.5} shade="#1f3e2b" />
      <PineTree position={[5.6, -0.55, -5.8]} scale={1.15} shade="#2a4f38" />
      <PineTree position={[-5.4, -0.55, -3.5]} scale={1.15} shade="#264733" />

      {/* Plush Woven Center Rug */}
      <mesh receiveShadow position={[0.6, 0.02, 0.15]}>
        <boxGeometry args={[3.45, 0.03, 2.85]} />
        <meshStandardMaterial color="#592e3b" roughness={0.96} />
      </mesh>
      <mesh receiveShadow position={[0.6, 0.025, 0.15]}>
        <boxGeometry args={[2.85, 0.032, 2.25]} />
        <meshStandardMaterial color="#7d4a3a" roughness={0.96} />
      </mesh>
      <mesh receiveShadow position={[0.6, 0.028, 0.15]}>
        <boxGeometry args={[1.95, 0.034, 1.45]} />
        <meshStandardMaterial color="#c99c63" roughness={0.95} />
      </mesh>

      {/* Stone Woodstove Hearth (-X wall, z = 0.22) */}
      <WoodstoveHearth position={[-2.95, 0, 0.22]} />

      {/* Hekate Altar Shelf, Brass Keys, Black Candles, Apothecary Jars, Triple-Moon */}
      <HekateAltarAndShelf lit={lampsOn} />

      {/* Cabin Kitchen Stove (-X wall, z = -2.55) */}
      <group position={[-2.95, 0, -2.55]}>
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

      {/* Cabin Kitchen Counter (-X wall, z = -1.25) */}
      <group position={[-2.95, 0, -1.25]}>
        <mesh castShadow receiveShadow position={[0, 0.42, 0]}>
          <boxGeometry args={[0.84, 0.84, 1.38]} />
          <meshStandardMaterial color="#4e3524" roughness={0.85} />
        </mesh>
        <mesh castShadow receiveShadow position={[0.02, 0.87, 0]}>
          <boxGeometry args={[0.9, 0.07, 1.44]} />
          <meshStandardMaterial color="#8d6241" roughness={0.72} />
        </mesh>
        {/* Kettle & mug */}
        <mesh castShadow position={[0.06, 0.99, -0.22]}>
          <cylinderGeometry args={[0.1, 0.13, 0.18, 12]} />
          <meshStandardMaterial color="#9e5a3c" roughness={0.35} metalness={0.45} />
        </mesh>
        <mesh castShadow position={[0.12, 0.96, 0.22]}>
          <cylinderGeometry args={[0.055, 0.05, 0.11, 12]} />
          <meshStandardMaterial color="#dcd3c6" roughness={0.4} />
        </mesh>
      </group>

      {/* Cozy Timber Bed with Patchwork Quilt (-X wall, z = 2.05) */}
      <group position={[-2.28, 0, 2.05]}>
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

      {/* Dining Table & Chair (x = 0.2, z = 1.45) */}
      <group position={[0.2, 0, 1.45]}>
        <mesh castShadow receiveShadow position={[0, 0.72, 0]}>
          <cylinderGeometry args={[0.58, 0.58, 0.06, 16]} />
          <meshStandardMaterial color="#6e472b" roughness={0.78} />
        </mesh>
        <mesh castShadow position={[0, 0.36, 0]}>
          <cylinderGeometry args={[0.09, 0.14, 0.7, 10]} />
          <meshStandardMaterial color="#573620" roughness={0.82} />
        </mesh>
        <mesh castShadow receiveShadow position={[0, 0.04, 0]}>
          <cylinderGeometry args={[0.32, 0.36, 0.06, 14]} />
          <meshStandardMaterial color="#573620" roughness={0.82} />
        </mesh>
        {/* Dining chair */}
        <group position={[0, 0, 0.65]}>
          <mesh castShadow receiveShadow position={[0, 0.42, 0]}>
            <boxGeometry args={[0.46, 0.06, 0.44]} />
            <meshStandardMaterial color="#6b4429" roughness={0.8} />
          </mesh>
          <mesh castShadow position={[0, 0.68, 0.19]}>
            <boxGeometry args={[0.46, 0.48, 0.06]} />
            <meshStandardMaterial color="#6b4429" roughness={0.8} />
          </mesh>
          {[
            [-0.18, 0.21, -0.17],
            [0.18, 0.21, -0.17],
            [-0.18, 0.21, 0.17],
            [0.18, 0.21, 0.17],
          ].map(([x, y, z], i) => (
            <mesh key={i} castShadow position={[x, y, z]}>
              <cylinderGeometry args={[0.025, 0.02, 0.42, 8]} />
              <meshStandardMaterial color="#4f311d" roughness={0.82} />
            </mesh>
          ))}
        </group>
      </group>

      {/* Cabin TV & Cozy Forest-Green Couch (x = 2.35) */}
      <CabinTelevision active={tvActive} />
      <group position={[2.35, 0, -1.05]}>
        <mesh castShadow receiveShadow position={[0, 0.22, 0]}>
          <boxGeometry args={[1.65, 0.36, 0.84]} />
          <meshStandardMaterial color="#445c4c" roughness={0.92} />
        </mesh>
        <mesh castShadow receiveShadow position={[0, 0.56, 0.32]}>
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
        <mesh castShadow position={[-0.5, 0.52, 0.14]} rotation={[0.2, 0, 0.18]}>
          <boxGeometry args={[0.3, 0.28, 0.12]} />
          <meshStandardMaterial color="#a65b42" roughness={0.88} />
        </mesh>
        <mesh castShadow position={[0.5, 0.52, 0.14]} rotation={[0.2, 0, -0.15]}>
          <boxGeometry args={[0.3, 0.28, 0.12]} />
          <meshStandardMaterial color="#d4a359" roughness={0.88} />
        </mesh>
      </group>

      {/* Cozy Armchair & Warm Reading Lamp (x = 2.25, z = 1.65) */}
      <group position={[2.25, 0, 1.65]} rotation={[0, -Math.PI * 0.35, 0]}>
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

      {/* Side Table with Reading Lamp & Apothecary Candle */}
      <group position={[2.95, 0, 0.72]}>
        <mesh castShadow receiveShadow position={[0, 0.28, 0]}>
          <cylinderGeometry args={[0.26, 0.26, 0.56, 12]} />
          <meshStandardMaterial color="#593a25" roughness={0.8} />
        </mesh>
        <mesh castShadow position={[0.04, 0.68, -0.04]}>
          <cylinderGeometry args={[0.04, 0.07, 0.22, 10]} />
          <meshStandardMaterial color="#a88044" roughness={0.45} metalness={0.5} />
        </mesh>
        <mesh castShadow position={[0.04, 0.86, -0.04]}>
          <cylinderGeometry args={[0.12, 0.19, 0.22, 14]} />
          <meshStandardMaterial
            color={lampsOn ? '#ffe7b3' : '#d8cbb5'}
            emissive={lampsOn ? '#ff9d3b' : '#000000'}
            emissiveIntensity={lampsOn ? 1.15 : 0}
            roughness={0.5}
          />
        </mesh>
        {lampsOn && (
          <pointLight
            position={[0.04, 0.85, -0.04]}
            color="#ffaa4c"
            intensity={2.2}
            distance={5.5}
            decay={1.8}
          />
        )}
      </group>
    </group>
  );
};
