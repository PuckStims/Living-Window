import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface RisingSteamProps {
  position: [number, number, number];
  active: boolean;
}

export const RisingSteam: React.FC<RisingSteamProps> = ({ position, active }) => {
  const puffsRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!puffsRef.current || !active) return;
    const t = clock.getElapsedTime();
    puffsRef.current.children.forEach((child, idx) => {
      const phase = (t * 0.55 + idx * 0.33) % 1;
      child.position.y = phase * 0.65;
      child.position.x = Math.sin(t * 1.8 + idx * 2.1) * 0.05;
      child.position.z = Math.cos(t * 1.5 + idx * 1.7) * 0.04;
      const s = 0.45 + phase * 0.9;
      child.scale.setScalar(s);
      const mesh = child as THREE.Mesh;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      mat.opacity = (1 - phase) * 0.42;
    });
  });

  if (!active) return null;

  return (
    <group ref={puffsRef} position={position}>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.058, 8, 8]} />
          <meshStandardMaterial
            color="#f7f4ee"
            transparent
            opacity={0.35}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
};
