import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface WeatherParticlesProps {
  isRaining: boolean;
  isSnowing: boolean;
}

const PARTICLE_COUNT = 140;
const sharedDummy = new THREE.Object3D();

interface DropTable {
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;
  speed: Float32Array;
  drift: Float32Array;
}

function createExteriorDrops(count: number): DropTable {
  const x = new Float32Array(count);
  const y = new Float32Array(count);
  const z = new Float32Array(count);
  const speed = new Float32Array(count);
  const drift = new Float32Array(count);

  let seed = 918273;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < count; i++) {
    // Distribute around outdoor grounds, sea terrace / porch, and back exterior
    let px = -9 + rand() * 20;
    let pz = -11.5 + rand() * 17.5;

    // Push drops out of the roofed indoor zone (x in [-5.8, 2.3], z in [-3.7, 3.4])
    if (px >= -5.8 && px <= 2.3 && pz >= -3.7 && pz <= 3.4) {
      if (i % 3 === 0) {
        px = 2.4 + rand() * 7.0; // over outdoor terrace/porch & cliffside
      } else if (i % 3 === 1) {
        pz = -4.0 - rand() * 7.5; // behind back wall
      } else {
        px = -6.0 - rand() * 3.5; // left exterior
      }
    }

    x[i] = px;
    y[i] = rand() * 11;
    z[i] = pz;
    speed[i] = 0.7 + rand() * 0.6;
    drift[i] = rand() * Math.PI * 2;
  }

  return { x, y, z, speed, drift };
}

export const WeatherParticles: React.FC<WeatherParticlesProps> = ({
  isRaining,
  isSnowing,
}) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dropsRef = useRef<DropTable | null>(null);
  if (dropsRef.current === null) {
    dropsRef.current = createExteriorDrops(PARTICLE_COUNT);
  }

  useFrame(({ clock }, delta) => {
    const mesh = meshRef.current;
    const drops = dropsRef.current;
    if (!mesh || !drops || (!isRaining && !isSnowing)) return;

    const dt = Math.min(delta, 0.1);
    const t = clock.getElapsedTime();

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      let py = drops.y[i];
      let px = drops.x[i];

      if (isRaining) {
        py -= dt * 11.5 * drops.speed[i];
        if (py < -1.5) py = 9.5;
      } else {
        py -= dt * 1.45 * drops.speed[i];
        px += Math.sin(t * 1.2 + drops.drift[i]) * 0.35;
        if (py < -1.2) py = 9.5;
      }

      drops.y[i] = py;
      sharedDummy.position.set(px, py, drops.z[i]);
      sharedDummy.rotation.set(0, 0, 0);
      sharedDummy.scale.setScalar(1);
      sharedDummy.updateMatrix();
      mesh.setMatrixAt(i, sharedDummy.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
  });

  if (!isRaining && !isSnowing) return null;

  return (
    <instancedMesh
      key={isRaining ? 'rain' : 'snow'}
      ref={meshRef}
      args={[undefined, undefined, PARTICLE_COUNT]}
      frustumCulled={false}
    >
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
    </instancedMesh>
  );
};
