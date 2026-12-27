import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { PetState } from '../engine/types';
import {
  findPath,
  findRoomAtPosition,
  type WorldLayout,
} from '../engine/world/layout';

interface PetCatProps {
  petState: PetState;
  targetAnchorId: string;
  targetOffset: [number, number];
  worldLayout: WorldLayout;
  petPosRef: React.MutableRefObject<THREE.Vector3>;
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

const CAT_BLACK = '#1c1c24';
const CAT_PAW = '#25252e';
const EAR_INNER = '#6e545c';

export const PetCat: React.FC<PetCatProps> = ({
  petState,
  targetAnchorId,
  targetOffset,
  worldLayout,
  petPosRef,
}) => {
  const rootRef = useRef<THREE.Group>(null);
  const bodyGroupRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Mesh>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftEarRef = useRef<THREE.Group>(null);
  const rightEarRef = useRef<THREE.Group>(null);
  const tailBaseRef = useRef<THREE.Group>(null);
  const tailTipRef = useRef<THREE.Group>(null);
  const frontLeftLegRef = useRef<THREE.Mesh>(null);
  const frontRightLegRef = useRef<THREE.Mesh>(null);
  const backLeftLegRef = useRef<THREE.Mesh>(null);
  const backRightLegRef = useRef<THREE.Mesh>(null);

  const lastLayoutRef = useRef<WorldLayout>(worldLayout);

  const targetAnchor = useMemo(
    () =>
      worldLayout.anchors.find((a) => a.id === targetAnchorId) ??
      worldLayout.anchors[0],
    [worldLayout, targetAnchorId],
  );

  const finalGoalPos = useMemo<[number, number, number]>(
    () => [
      targetAnchor.position[0] + targetOffset[0],
      0,
      targetAnchor.position[2] + targetOffset[1],
    ],
    [targetAnchor, targetOffset],
  );

  const navState = useRef({
    pos: new THREE.Vector3(finalGoalPos[0], 0, finalGoalPos[2]),
    rotY: targetAnchor.rotationY,
    path: [finalGoalPos] as [number, number, number][],
    pathIndex: 0,
    isWalking: false,
  });

  useEffect(() => {
    const nav = navState.current;
    if (lastLayoutRef.current !== worldLayout) {
      lastLayoutRef.current = worldLayout;
      nav.pos.set(finalGoalPos[0], 0, finalGoalPos[2]);
      nav.rotY = targetAnchor.rotationY;
      nav.path = [finalGoalPos];
      nav.pathIndex = 0;
      petPosRef.current.copy(nav.pos);
      return;
    }

    const fromPos: [number, number, number] = [nav.pos.x, 0, nav.pos.z];
    const currentRoom = findRoomAtPosition(worldLayout, fromPos);
    const anchorPath = findPath(
      worldLayout,
      fromPos,
      targetAnchor.id,
      currentRoom?.id,
    );

    // Replace final anchor point with the non-overlapping offset point in the same room
    const adjusted =
      anchorPath.length > 0
        ? [...anchorPath.slice(0, -1), finalGoalPos]
        : [finalGoalPos];
    nav.path = adjusted;
    nav.pathIndex = 0;
  }, [worldLayout, targetAnchor, finalGoalPos, petPosRef]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1);
    const t = clock.getElapsedTime();
    const nav = navState.current;

    const currentTarget =
      nav.path[Math.min(nav.pathIndex, nav.path.length - 1)] ?? finalGoalPos;

    const dx = currentTarget[0] - nav.pos.x;
    const dz = currentTarget[2] - nav.pos.z;
    const dist = Math.hypot(dx, dz);

    const isFinalPoint = nav.pathIndex >= nav.path.length - 1;
    const arrived = isFinalPoint && dist < 0.06;

    if (!isFinalPoint && dist < 0.22) {
      nav.pathIndex += 1;
    }

    nav.isWalking = !arrived;

    if (!arrived && dist > 0.01) {
      const speed = 2.2;
      const step = Math.min(dist, speed * dt);
      nav.pos.x += (dx / dist) * step;
      nav.pos.z += (dz / dist) * step;
      const walkYaw = Math.atan2(dx, dz);
      nav.rotY = lerpAngle(nav.rotY, walkYaw, Math.min(1, dt * 9));
    } else {
      nav.pos.x = THREE.MathUtils.lerp(
        nav.pos.x,
        finalGoalPos[0],
        Math.min(1, dt * 10),
      );
      nav.pos.z = THREE.MathUtils.lerp(
        nav.pos.z,
        finalGoalPos[2],
        Math.min(1, dt * 10),
      );
      nav.rotY = lerpAngle(
        nav.rotY,
        targetAnchor.rotationY,
        Math.min(1, dt * 6),
      );
    }

    petPosRef.current.copy(nav.pos);
    if (rootRef.current) {
      rootRef.current.position.copy(nav.pos);
      rootRef.current.rotation.y = nav.rotY;
    }

    const body = bodyGroupRef.current;
    const torso = torsoRef.current;
    const head = headRef.current;
    const lEar = leftEarRef.current;
    const rEar = rightEarRef.current;
    const tailBase = tailBaseRef.current;
    const tailTip = tailTipRef.current;
    const fL = frontLeftLegRef.current;
    const fR = frontRightLegRef.current;
    const bL = backLeftLegRef.current;
    const bR = backRightLegRef.current;

    if (
      !body ||
      !torso ||
      !head ||
      !lEar ||
      !rEar ||
      !tailBase ||
      !tailTip ||
      !fL ||
      !fR ||
      !bL ||
      !bR
    ) {
      return;
    }

    let bodyY = 0;
    let bodyRotX = 0;
    let torsoScaleY = 1;
    let torsoScaleX = 1;
    let headY = 0.24;
    let headZ = 0.16;
    let headRotX = 0;
    let headRotY = 0;
    let tailRotX = 0.55;
    let tailRotY = 0;
    let tailTipRotZ = 0;
    let earTwitch = 0;
    let fLegX = 0;
    let bLegX = 0;

    if (nav.isWalking) {
      // Agile feline trot with upright bouncy tail
      const stride = t * 13;
      bodyY = Math.abs(Math.sin(stride)) * 0.025;
      fLegX = Math.sin(stride) * 0.55;
      bLegX = -Math.sin(stride) * 0.55;
      tailRotX = 0.22 + Math.sin(t * 4) * 0.08;
      tailRotY = Math.sin(t * 3.5) * 0.18;
    } else if (petState === 'NAP_HEARTH' || petState === 'NAP_SUNBEAM') {
      // Curled-up sleeping loaf with slow breathing and tucked tail
      bodyY = -0.07;
      torsoScaleX = 1.18;
      torsoScaleY = 0.78 + Math.sin(t * 1.4) * 0.035;
      headY = 0.16;
      headZ = 0.14;
      headRotX = 0.35;
      headRotY = 0.28;
      tailRotX = 1.35;
      tailRotY = 1.15;
      tailTipRotZ = 0.45;
    } else if (petState === 'GROOM_STRETCH') {
      // Cute arched-back cat stretch
      const arc = 0.5 + 0.5 * Math.sin(t * 1.8);
      bodyY = 0.02;
      bodyRotX = -0.22 * arc;
      torsoScaleY = 1 + arc * 0.16;
      headY = 0.19 - arc * 0.03;
      headRotX = 0.35;
      tailRotX = 0.15;
      tailRotY = Math.sin(t * 2.5) * 0.14;
    } else {
      // Alert upright sitting posture (KITCHEN_SUPERVISE / WINDOW_WATCH / FOLLOW_RESIDENT)
      bodyY = -0.02;
      bodyRotX = -0.28;
      headY = 0.28;
      headZ = 0.14;
      headRotX = 0.18;
      headRotY = Math.sin(t * 0.7) * 0.22;
      tailRotX = 1.15;
      tailRotY = Math.sin(t * 2.2) * 0.28;
      tailTipRotZ = Math.cos(t * 3.1) * 0.22;
      earTwitch = Math.sin(t * 7.5) > 0.96 ? 0.24 : 0;
    }

    const k = Math.min(1, dt * 10);
    body.position.y = THREE.MathUtils.lerp(body.position.y, bodyY, k);
    body.rotation.x = THREE.MathUtils.lerp(body.rotation.x, bodyRotX, k);
    torso.scale.y = THREE.MathUtils.lerp(torso.scale.y, torsoScaleY, k);
    torso.scale.x = THREE.MathUtils.lerp(torso.scale.x, torsoScaleX, k);

    head.position.y = THREE.MathUtils.lerp(head.position.y, headY, k);
    head.position.z = THREE.MathUtils.lerp(head.position.z, headZ, k);
    head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, headRotX, k);
    head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, headRotY, k);

    lEar.rotation.z = THREE.MathUtils.lerp(lEar.rotation.z, 0.2 + earTwitch, k);
    rEar.rotation.z = THREE.MathUtils.lerp(rEar.rotation.z, -0.2 - earTwitch * 0.5, k);

    tailBase.rotation.x = THREE.MathUtils.lerp(tailBase.rotation.x, tailRotX, k);
    tailBase.rotation.y = THREE.MathUtils.lerp(tailBase.rotation.y, tailRotY, k);
    tailTip.rotation.z = THREE.MathUtils.lerp(tailTip.rotation.z, tailTipRotZ, k);

    fL.rotation.x = THREE.MathUtils.lerp(fL.rotation.x, fLegX, k);
    fR.rotation.x = THREE.MathUtils.lerp(fR.rotation.x, -fLegX, k);
    bL.rotation.x = THREE.MathUtils.lerp(bL.rotation.x, bLegX, k);
    bR.rotation.x = THREE.MathUtils.lerp(bR.rotation.x, -bLegX, k);
  });

  return (
    <group ref={rootRef}>
      <group ref={bodyGroupRef}>
        {/* Torso */}
        <mesh
          ref={torsoRef}
          castShadow
          receiveShadow
          position={[0, 0.14, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <capsuleGeometry args={[0.085, 0.2, 6, 12]} />
          <meshStandardMaterial color={CAT_BLACK} roughness={0.78} />
        </mesh>

        {/* Dainty Paws / Legs */}
        <mesh ref={frontLeftLegRef} castShadow position={[-0.05, 0.06, 0.1]}>
          <capsuleGeometry args={[0.024, 0.08, 4, 8]} />
          <meshStandardMaterial color={CAT_PAW} roughness={0.82} />
        </mesh>
        <mesh ref={frontRightLegRef} castShadow position={[0.05, 0.06, 0.1]}>
          <capsuleGeometry args={[0.024, 0.08, 4, 8]} />
          <meshStandardMaterial color={CAT_PAW} roughness={0.82} />
        </mesh>
        <mesh ref={backLeftLegRef} castShadow position={[-0.055, 0.06, -0.1]}>
          <capsuleGeometry args={[0.026, 0.08, 4, 8]} />
          <meshStandardMaterial color={CAT_PAW} roughness={0.82} />
        </mesh>
        <mesh ref={backRightLegRef} castShadow position={[0.055, 0.06, -0.1]}>
          <capsuleGeometry args={[0.026, 0.08, 4, 8]} />
          <meshStandardMaterial color={CAT_PAW} roughness={0.82} />
        </mesh>

        {/* Segmented Curved Tail */}
        <group ref={tailBaseRef} position={[0, 0.16, -0.15]}>
          <mesh castShadow position={[0, 0.09, 0]}>
            <cylinderGeometry args={[0.018, 0.022, 0.18, 6]} />
            <meshStandardMaterial color={CAT_BLACK} roughness={0.78} />
          </mesh>
          <group ref={tailTipRef} position={[0, 0.17, 0]} rotation={[0.45, 0, 0]}>
            <mesh castShadow position={[0, 0.07, 0]}>
              <cylinderGeometry args={[0.013, 0.018, 0.14, 6]} />
              <meshStandardMaterial color={CAT_BLACK} roughness={0.78} />
            </mesh>
          </group>
        </group>

        {/* Articulated Cat Head, Ears & Warm Amber Eyes */}
        <group ref={headRef} position={[0, 0.24, 0.16]}>
          <mesh castShadow>
            <sphereGeometry args={[0.092, 14, 14]} />
            <meshStandardMaterial color={CAT_BLACK} roughness={0.76} />
          </mesh>

          {/* Left Ear */}
          <group ref={leftEarRef} position={[-0.052, 0.08, -0.01]} rotation={[0, 0, 0.2]}>
            <mesh castShadow>
              <coneGeometry args={[0.036, 0.072, 4]} />
              <meshStandardMaterial color={CAT_BLACK} roughness={0.8} />
            </mesh>
            <mesh position={[0, -0.005, 0.012]}>
              <coneGeometry args={[0.02, 0.044, 3]} />
              <meshStandardMaterial color={EAR_INNER} roughness={0.85} />
            </mesh>
          </group>

          {/* Right Ear */}
          <group ref={rightEarRef} position={[0.052, 0.08, -0.01]} rotation={[0, 0, -0.2]}>
            <mesh castShadow>
              <coneGeometry args={[0.036, 0.072, 4]} />
              <meshStandardMaterial color={CAT_BLACK} roughness={0.8} />
            </mesh>
            <mesh position={[0, -0.005, 0.012]}>
              <coneGeometry args={[0.02, 0.044, 3]} />
              <meshStandardMaterial color={EAR_INNER} roughness={0.85} />
            </mesh>
          </group>

          {/* Bright Warm Amber/Gold Eyes */}
          <mesh position={[-0.034, 0.01, 0.08]}>
            <sphereGeometry args={[0.015, 8, 8]} />
            <meshStandardMaterial
              color="#f2b632"
              emissive="#d48c17"
              emissiveIntensity={0.45}
              roughness={0.2}
            />
          </mesh>
          <mesh position={[0.034, 0.01, 0.08]}>
            <sphereGeometry args={[0.015, 8, 8]} />
            <meshStandardMaterial
              color="#f2b632"
              emissive="#d48c17"
              emissiveIntensity={0.45}
              roughness={0.2}
            />
          </mesh>

          {/* Tiny Pink-Grey Nose */}
          <mesh position={[0, -0.015, 0.088]}>
            <sphereGeometry args={[0.01, 6, 6]} />
            <meshStandardMaterial color="#8c6d75" roughness={0.6} />
          </mesh>
        </group>
      </group>
    </group>
  );
};
