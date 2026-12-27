import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface FlickeringFlameProps {
  position?: [number, number, number];
  active?: boolean;
  scale?: number;
  color?: string;
  emissiveColor?: string;
  withLight?: boolean;
  lightIntensity?: number;
  lightDistance?: number;
  lightOffset?: [number, number, number];
  phaseSeed?: number;
}

export const FlickeringFlame: React.FC<FlickeringFlameProps> = ({
  position = [0, 0, 0],
  active = true,
  scale = 1,
  color = '#ffd873',
  emissiveColor = '#ff9422',
  withLight = false,
  lightIntensity = 1.8,
  lightDistance = 5.5,
  lightOffset = [0, 0.12, 0],
  phaseSeed = 0,
}) => {
  const flameRef = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  useFrame(({ clock }) => {
    if (!active) return;
    const t = clock.getElapsedTime() + phaseSeed;
    const pulse = 0.9 + Math.sin(t * 9.2) * 0.11 + Math.cos(t * 14.7) * 0.06;

    if (flameRef.current) {
      flameRef.current.scale.set(
        scale * (0.94 + Math.sin(t * 11.1) * 0.08),
        scale * (0.88 + Math.cos(t * 12.3) * 0.18),
        scale * (0.94 + Math.sin(t * 11.1) * 0.08),
      );
    }
    if (lightRef.current) {
      lightRef.current.intensity = lightIntensity * pulse;
    }
  });

  if (!active) return null;

  return (
    <group position={position}>
      <mesh ref={flameRef}>
        <coneGeometry args={[0.022, 0.08, 8]} />
        <meshStandardMaterial
          color={color}
          emissive={emissiveColor}
          emissiveIntensity={2.4}
          roughness={0.2}
        />
      </mesh>
      {withLight && (
        <pointLight
          ref={lightRef}
          position={lightOffset}
          color={emissiveColor}
          intensity={lightIntensity}
          distance={lightDistance}
          decay={1.85}
        />
      )}
    </group>
  );
};
