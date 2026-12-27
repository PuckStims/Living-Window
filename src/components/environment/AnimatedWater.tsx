import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { smoothstep } from '../../engine/world/noise';

interface AnimatedWaterProps {
  position?: [number, number, number];
  radius?: number;
  shoreRadius?: number;
  shallowColor?: string;
  deepColor?: string;
  nightFactor?: number;
  ecoMode?: boolean;
  /** Optional scaleX/scaleZ for elliptical ponds or streams */
  scaleXZ?: [number, number];
}

export const AnimatedWater: React.FC<AnimatedWaterProps> = ({
  position = [0, -2.35, 0],
  radius = 112,
  shoreRadius = 15,
  shallowColor = '#33a8b0',
  deepColor = '#15548a',
  nightFactor = 0,
  ecoMode = false,
  scaleXZ = [1, 1],
}) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.MeshStandardMaterial>(null);
  const lastFrameRef = useRef(0);

  const geometry = useMemo(() => {
    const geo = new THREE.RingGeometry(0.01, radius, 72, 24);
    geo.rotateX(-Math.PI / 2);

    const posAttr = geo.attributes.position as THREE.BufferAttribute;
    const count = posAttr.count;
    const colors = new Float32Array(count * 3);

    const cShallow = new THREE.Color(shallowColor);
    const cDeep = new THREE.Color(deepColor);
    const tmp = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const vx = posAttr.getX(i);
      const vz = posAttr.getZ(i);
      const dist = Math.hypot(vx, vz);
      const t = smoothstep(shoreRadius * 0.45, shoreRadius * 1.45, dist);
      tmp.copy(cShallow).lerp(cDeep, t);
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [radius, shoreRadius, shallowColor, deepColor]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (ecoMode && t - lastFrameRef.current < 0.12) {
      return;
    }
    lastFrameRef.current = t;

    if (meshRef.current) {
      meshRef.current.position.y = position[1] + Math.sin(t * 0.75) * 0.035;
    }
    if (matRef.current) {
      const baseEmissive = nightFactor > 0.5 ? 0.12 : 0.22;
      matRef.current.emissiveIntensity =
        baseEmissive + Math.sin(t * 1.1) * 0.04;
    }
  });

  return (
    <mesh
      ref={meshRef}
      geometry={geometry}
      position={position}
      scale={[scaleXZ[0], 1, scaleXZ[1]]}
      receiveShadow={false}
    >
      <meshStandardMaterial
        ref={matRef}
        vertexColors
        emissive={nightFactor > 0.5 ? '#071426' : '#0b3859'}
        emissiveIntensity={0.22}
        roughness={0.18}
        metalness={0.34}
      />
    </mesh>
  );
};
