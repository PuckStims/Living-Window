import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface WeatherParticlesProps {
  isRaining: boolean;
  isSnowing: boolean;
}

interface DropSeed {
  x: number;
  y: number;
  z: number;
  speed: number;
  drift: number;
}

function generateExteriorDrops(count: number): DropSeed[] {
  const seeds: DropSeed[] = [];
  for (let i = 0; i < count; i++) {
    // Place drops exclusively outside the 7x7 interior walls (z < -3.8 or x < -3.8 or far outer sky)
    let x = (Math.random() - 0.5) * 18;
    let z = -4.0 - Math.random() * 10;
    if (i % 3 === 0) {
      x = -4.2 - Math.random() * 7;
      z = (Math.random() - 0.5) * 14;
    }
    seeds.push({
      x,
      y: Math.random() * 11,
      z,
      speed: 0.7 + Math.random() * 0.6,
      drift: Math.random() * Math.PI * 2,
    });
  }
  return seeds;
}

export const WeatherParticles: React.FC<WeatherParticlesProps> = ({
  isRaining,
  isSnowing,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const seeds = useMemo(() => generateExteriorDrops(95), []);

  useFrame(({ clock }, delta) => {
    if (!groupRef.current || (!isRaining && !isSnowing)) return;
    const dt = Math.min(delta, 0.08);
    const t = clock.getElapsedTime();

    groupRef.current.children.forEach((child, idx) => {
      const s = seeds[idx];
      if (!s) return;
      if (isRaining) {
        child.position.y -= dt * 11.5 * s.speed;
        if (child.position.y < -1.5) {
          child.position.y = 9.5;
        }
      } else if (isSnowing) {
        child.position.y -= dt * 1.45 * s.speed;
        child.position.x = s.x + Math.sin(t * 1.2 + s.drift) * 0.35;
        if (child.position.y < -1.2) {
          child.position.y = 9.5;
        }
      }
    });
  });

  if (!isRaining && !isSnowing) return null;

  return (
    <group ref={groupRef}>
      {seeds.map((s, idx) => (
        <mesh key={idx} position={[s.x, s.y, s.z]}>
          {isRaining ? (
            <cylinderGeometry args={[0.01, 0.01, 0.36, 4]} />
          ) : (
            <dodecahedronGeometry args={[0.055, 0]} />
          )}
          <meshBasicMaterial
            color={isRaining ? '#b7d4f2' : '#f2f7ff'}
            transparent
            opacity={isRaining ? 0.42 : 0.72}
          />
        </mesh>
      ))}
    </group>
  );
};
