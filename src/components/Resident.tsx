import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { ResidentState, SlotName } from '../engine/types';
import type { SlotTransform } from '../skins/types';

interface ResidentProps {
  residentState: ResidentState;
  targetSlot: SlotName;
  slots: Record<SlotName, SlotTransform>;
  sweaterColor: string;
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

function SteamPuffs({
  position,
  active,
}: {
  position: [number, number, number];
  active: boolean;
}) {
  const puffsRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!puffsRef.current || !active) return;
    const t = clock.getElapsedTime();
    puffsRef.current.children.forEach((child, idx) => {
      const phase = (t * 0.55 + idx * 0.33) % 1;
      child.position.y = phase * 0.65;
      child.position.x = Math.sin(t * 1.8 + idx * 2.1) * 0.05;
      child.position.z = Math.cos(t * 1.5 + idx * 1.7) * 0.04;
      const scale = 0.45 + phase * 0.9;
      child.scale.setScalar(scale);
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
          <sphereGeometry args={[0.06, 8, 8]} />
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
}

export const Resident: React.FC<ResidentProps> = ({
  residentState,
  targetSlot,
  slots,
  sweaterColor,
}) => {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const bookRef = useRef<THREE.Group>(null);

  const navState = useRef({
    pos: new THREE.Vector3(
      slots[targetSlot].position[0],
      slots[targetSlot].position[1],
      slots[targetSlot].position[2],
    ),
    rotY: slots[targetSlot].rotationY,
    isWalking: false,
    usingWaypoint: false,
  });

  const safeHub = useMemo(() => new THREE.Vector3(0.35, 0, -0.25), []);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.08);
    const t = clock.getElapsedTime();
    const goal = slots[targetSlot];
    const goalVec = new THREE.Vector3(
      goal.position[0],
      goal.position[1],
      goal.position[2],
    );

    const nav = navState.current;
    const flatDistToGoal = Math.hypot(
      goalVec.x - nav.pos.x,
      goalVec.z - nav.pos.z,
    );

    // Determine if we should route via central rug hub to avoid cutting across furniture
    let steerTarget = goalVec;
    if (flatDistToGoal > 2.6 && nav.pos.distanceTo(safeHub) > 1.2) {
      const midDist = Math.hypot(safeHub.x - nav.pos.x, safeHub.z - nav.pos.z);
      if (midDist > 0.45 && flatDistToGoal > midDist + 0.6) {
        steerTarget = safeHub;
        nav.usingWaypoint = true;
      } else {
        nav.usingWaypoint = false;
      }
    } else {
      nav.usingWaypoint = false;
    }

    const dx = steerTarget.x - nav.pos.x;
    const dz = steerTarget.z - nav.pos.z;
    const dist = Math.hypot(dx, dz);

    const arrived = flatDistToGoal < 0.08;
    nav.isWalking = !arrived;

    if (!arrived && dist > 0.01) {
      const speed = 1.85;
      const step = Math.min(dist, speed * dt);
      nav.pos.x += (dx / dist) * step;
      nav.pos.z += (dz / dist) * step;
      // Ground level while walking
      nav.pos.y = THREE.MathUtils.lerp(nav.pos.y, 0, Math.min(1, dt * 10));
      const walkYaw = Math.atan2(dx, dz);
      nav.rotY = lerpAngle(nav.rotY, walkYaw, Math.min(1, dt * 8));
    } else {
      nav.pos.x = THREE.MathUtils.lerp(nav.pos.x, goalVec.x, Math.min(1, dt * 10));
      nav.pos.z = THREE.MathUtils.lerp(nav.pos.z, goalVec.z, Math.min(1, dt * 10));
      nav.pos.y = THREE.MathUtils.lerp(nav.pos.y, goalVec.y, Math.min(1, dt * 10));
      nav.rotY = lerpAngle(nav.rotY, goal.rotationY, Math.min(1, dt * 7));
    }

    if (rootRef.current) {
      rootRef.current.position.copy(nav.pos);
      rootRef.current.rotation.y = nav.rotY;
    }

    // Procedural pose & idle animations
    const body = bodyRef.current;
    const head = headRef.current;
    const lArm = leftArmRef.current;
    const rArm = rightArmRef.current;
    const lLeg = leftLegRef.current;
    const rLeg = rightLegRef.current;
    const book = bookRef.current;
    if (!body || !head || !lArm || !rArm || !lLeg || !rLeg) return;

    // Reset defaults smoothly
    let bodyY = 0;
    let bodyRotX = 0;
    let bodyRotZ = 0;
    let headRotX = 0;
    let headRotY = 0;
    let lArmRotX = 0;
    let rArmRotX = 0;
    let lArmRotZ = 0.08;
    let rArmRotZ = -0.08;
    let lLegRotX = 0;
    let rLegRotX = 0;
    let showBook = false;

    if (nav.isWalking) {
      const stride = t * 9;
      bodyY = Math.abs(Math.sin(stride)) * 0.045;
      lLegRotX = Math.sin(stride) * 0.52;
      rLegRotX = -Math.sin(stride) * 0.52;
      lArmRotX = -Math.sin(stride) * 0.42;
      rArmRotX = Math.sin(stride) * 0.42;
    } else {
      switch (residentState) {
        case 'SLEEP': {
          bodyY = 0.16 + Math.sin(t * 1.4) * 0.014;
          bodyRotX = -Math.PI / 2;
          lArmRotZ = 0.14;
          rArmRotZ = -0.14;
          break;
        }
        case 'READ': {
          bodyY = -0.14;
          lLegRotX = -Math.PI / 2.25;
          rLegRotX = -Math.PI / 2.25;
          lArmRotX = -0.82;
          rArmRotX = -0.82;
          lArmRotZ = -0.22;
          rArmRotZ = 0.22;
          headRotX = 0.28 + Math.sin(t * 1.1) * 0.04;
          headRotY = Math.sin(t * 0.65) * 0.08;
          showBook = true;
          break;
        }
        case 'WATCH_TV': {
          bodyY = -0.15;
          bodyRotX = -0.12;
          lLegRotX = -Math.PI / 2.2;
          rLegRotX = -Math.PI / 2.2;
          lArmRotX = -0.35;
          rArmRotX = -0.35;
          headRotX = -0.05 + Math.sin(t * 0.9) * 0.03;
          headRotY = Math.sin(t * 0.5) * 0.06;
          break;
        }
        case 'EAT': {
          bodyY = -0.13;
          lLegRotX = -Math.PI / 2.2;
          rLegRotX = -Math.PI / 2.2;
          lArmRotX = -0.55;
          rArmRotX = -0.75 + Math.sin(t * 2.8) * 0.22;
          headRotX = 0.16 + Math.sin(t * 2.8) * 0.05;
          break;
        }
        case 'COOK': {
          bodyY = Math.abs(Math.sin(t * 2.5)) * 0.02;
          rArmRotX = -0.72 + Math.sin(t * 3.4) * 0.18;
          rArmRotZ = -0.15 + Math.cos(t * 3.4) * 0.12;
          lArmRotX = -0.35;
          headRotX = 0.14;
          break;
        }
        case 'BREW_DRINK': {
          bodyY = Math.sin(t * 1.8) * 0.012;
          rArmRotX = -0.62 + Math.sin(t * 2.2) * 0.12;
          lArmRotX = -0.25;
          headRotX = 0.12;
          break;
        }
        case 'STRETCH': {
          const reach = 0.5 + 0.5 * Math.sin(t * 1.5);
          bodyY = reach * 0.04;
          bodyRotZ = Math.sin(t * 0.85) * 0.09;
          lArmRotX = -2.35 - reach * 0.35;
          rArmRotX = -2.35 - reach * 0.35;
          lArmRotZ = 0.28;
          rArmRotZ = -0.28;
          headRotX = -0.14 * reach;
          break;
        }
        case 'WINDOW_GAZE': {
          bodyY = Math.sin(t * 1.2) * 0.01;
          bodyRotZ = Math.sin(t * 0.6) * 0.03;
          lArmRotX = -0.18;
          rArmRotX = -0.18;
          headRotY = Math.sin(t * 0.55) * 0.16;
          headRotX = -0.06;
          break;
        }
      }
    }

    const k = Math.min(1, dt * 10);
    body.position.y = THREE.MathUtils.lerp(body.position.y, bodyY, k);
    body.rotation.x = THREE.MathUtils.lerp(body.rotation.x, bodyRotX, k);
    body.rotation.z = THREE.MathUtils.lerp(body.rotation.z, bodyRotZ, k);
    head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, headRotX, k);
    head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, headRotY, k);
    lArm.rotation.x = THREE.MathUtils.lerp(lArm.rotation.x, lArmRotX, k);
    rArm.rotation.x = THREE.MathUtils.lerp(rArm.rotation.x, rArmRotX, k);
    lArm.rotation.z = THREE.MathUtils.lerp(lArm.rotation.z, lArmRotZ, k);
    rArm.rotation.z = THREE.MathUtils.lerp(rArm.rotation.z, rArmRotZ, k);
    lLeg.rotation.x = THREE.MathUtils.lerp(lLeg.rotation.x, lLegRotX, k);
    rLeg.rotation.x = THREE.MathUtils.lerp(rLeg.rotation.x, rLegRotX, k);
    if (book) {
      book.visible = showBook;
    }
  });

  const cookingActive = residentState === 'COOK';
  const brewingActive = residentState === 'BREW_DRINK';

  return (
    <group>
      {/* Kitchen steam particles tied to stove & counter slots */}
      <SteamPuffs
        position={[slots.stove.position[0] - 0.72, 1.18, slots.stove.position[2] - 0.18]}
        active={cookingActive}
      />
      <SteamPuffs
        position={[slots.counter.position[0] - 0.72, 1.05, slots.counter.position[2] + 0.22]}
        active={brewingActive}
      />

      {/* Resident Character Rig */}
      <group ref={rootRef}>
        <group ref={bodyRef}>
          {/* Legs */}
          <group ref={leftLegRef} position={[-0.085, 0.42, 0]}>
            <mesh castShadow position={[0, -0.2, 0]}>
              <capsuleGeometry args={[0.058, 0.28, 6, 10]} />
              <meshStandardMaterial color="#3c4657" roughness={0.85} />
            </mesh>
            <mesh castShadow position={[0, -0.39, 0.03]}>
              <boxGeometry args={[0.1, 0.06, 0.16]} />
              <meshStandardMaterial color="#593f32" roughness={0.85} />
            </mesh>
          </group>
          <group ref={rightLegRef} position={[0.085, 0.42, 0]}>
            <mesh castShadow position={[0, -0.2, 0]}>
              <capsuleGeometry args={[0.058, 0.28, 6, 10]} />
              <meshStandardMaterial color="#3c4657" roughness={0.85} />
            </mesh>
            <mesh castShadow position={[0, -0.39, 0.03]}>
              <boxGeometry args={[0.1, 0.06, 0.16]} />
              <meshStandardMaterial color="#593f32" roughness={0.85} />
            </mesh>
          </group>

          {/* Cozy Sweater Torso */}
          <mesh castShadow receiveShadow position={[0, 0.66, 0]}>
            <capsuleGeometry args={[0.165, 0.28, 8, 14]} />
            <meshStandardMaterial color={sweaterColor} roughness={0.88} />
          </mesh>

          {/* Left Arm */}
          <group ref={leftArmRef} position={[-0.21, 0.78, 0]}>
            <mesh castShadow position={[0, -0.14, 0]}>
              <capsuleGeometry args={[0.048, 0.22, 6, 10]} />
              <meshStandardMaterial color={sweaterColor} roughness={0.88} />
            </mesh>
            <mesh castShadow position={[0, -0.29, 0]}>
              <sphereGeometry args={[0.048, 10, 10]} />
              <meshStandardMaterial color="#f0c4a8" roughness={0.75} />
            </mesh>
          </group>

          {/* Right Arm */}
          <group ref={rightArmRef} position={[0.21, 0.78, 0]}>
            <mesh castShadow position={[0, -0.14, 0]}>
              <capsuleGeometry args={[0.048, 0.22, 6, 10]} />
              <meshStandardMaterial color={sweaterColor} roughness={0.88} />
            </mesh>
            <mesh castShadow position={[0, -0.29, 0]}>
              <sphereGeometry args={[0.048, 10, 10]} />
              <meshStandardMaterial color="#f0c4a8" roughness={0.75} />
            </mesh>
          </group>

          {/* Open Book Prop held during READ */}
          <group ref={bookRef} position={[0, 0.64, 0.27]} rotation={[0.45, 0, 0]} visible={false}>
            <mesh castShadow position={[-0.065, 0, 0]} rotation={[0, 0, 0.16]}>
              <boxGeometry args={[0.13, 0.02, 0.18]} />
              <meshStandardMaterial color="#f5efe2" roughness={0.85} />
            </mesh>
            <mesh castShadow position={[0.065, 0, 0]} rotation={[0, 0, -0.16]}>
              <boxGeometry args={[0.13, 0.02, 0.18]} />
              <meshStandardMaterial color="#f5efe2" roughness={0.85} />
            </mesh>
            <mesh position={[0, -0.012, 0]}>
              <boxGeometry args={[0.27, 0.012, 0.19]} />
              <meshStandardMaterial color="#6e3b4b" roughness={0.8} />
            </mesh>
          </group>

          {/* Head */}
          <group ref={headRef} position={[0, 1.04, 0]}>
            <mesh castShadow>
              <sphereGeometry args={[0.155, 16, 16]} />
              <meshStandardMaterial color="#f0c4a8" roughness={0.74} />
            </mesh>
            {/* Cozy hair cap + bun/waves */}
            <mesh castShadow position={[0, 0.035, -0.025]}>
              <sphereGeometry args={[0.162, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
              <meshStandardMaterial color="#3c2a24" roughness={0.86} />
            </mesh>
            <mesh castShadow position={[0, 0.09, -0.14]}>
              <sphereGeometry args={[0.072, 12, 12]} />
              <meshStandardMaterial color="#3c2a24" roughness={0.86} />
            </mesh>
            {/* Eyes */}
            <mesh position={[-0.052, 0.01, 0.14]}>
              <sphereGeometry args={[0.016, 8, 8]} />
              <meshStandardMaterial color="#231c1a" roughness={0.3} />
            </mesh>
            <mesh position={[0.052, 0.01, 0.14]}>
              <sphereGeometry args={[0.016, 8, 8]} />
              <meshStandardMaterial color="#231c1a" roughness={0.3} />
            </mesh>
            {/* Warm rosy cheeks */}
            <mesh position={[-0.085, -0.028, 0.122]}>
              <sphereGeometry args={[0.022, 8, 8]} />
              <meshStandardMaterial color="#e58e7e" roughness={0.85} />
            </mesh>
            <mesh position={[0.085, -0.028, 0.122]}>
              <sphereGeometry args={[0.022, 8, 8]} />
              <meshStandardMaterial color="#e58e7e" roughness={0.85} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
};
