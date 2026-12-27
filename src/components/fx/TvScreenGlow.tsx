import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface TvScreenGlowProps {
  active: boolean;
  width?: number;
  height?: number;
  position?: [number, number, number];
  rotationY?: number;
  lightOffset?: [number, number, number];
}

export const TvScreenGlow: React.FC<TvScreenGlowProps> = ({
  active,
  width = 1.04,
  height = 0.56,
  position = [0, 0, 0],
  rotationY = 0,
  lightOffset = [0, 0, 0.5],
}) => {
  const lightRef = useRef<THREE.PointLight>(null);
  const screenMatRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(({ clock }) => {
    if (!active) return;
    const t = clock.getElapsedTime();
    const flicker =
      0.86 +
      Math.sin(t * 7.1) * 0.09 +
      Math.sin(t * 16.3) * 0.06 +
      Math.cos(t * 3.2) * 0.07;

    if (lightRef.current) {
      lightRef.current.intensity = 1.75 * flicker;
    }
    if (screenMatRef.current) {
      screenMatRef.current.emissiveIntensity = 1.25 * flicker;
    }
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial
          ref={screenMatRef}
          color={active ? '#cce8ff' : '#171b23'}
          emissive={active ? '#8ec8ff' : '#000000'}
          emissiveIntensity={active ? 1.2 : 0}
          roughness={0.25}
        />
      </mesh>
      {active && (
        <pointLight
          ref={lightRef}
          position={lightOffset}
          color="#a8d8ff"
          intensity={1.7}
          distance={5.2}
          decay={1.9}
        />
      )}
    </group>
  );
};
