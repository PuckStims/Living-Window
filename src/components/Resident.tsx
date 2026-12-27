import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { ResidentState, SlotName } from '../engine/types';
import {
  findPath,
  findRoomAtPosition,
  type WorldLayout,
} from '../engine/world/layout';
import type { SlotTransform } from '../skins/types';
import { RisingSteam } from './fx/RisingSteam';

interface ResidentProps {
  residentState: ResidentState;
  targetAnchorId: string;
  worldLayout: WorldLayout;
  slots: Record<SlotName, SlotTransform>;
  sweaterColor: string;
  residentPosRef: React.MutableRefObject<THREE.Vector3>;
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

function steamOffsetFromSlot(
  slot: SlotTransform,
  y: number,
): [number, number, number] {
  return [
    slot.position[0] + Math.sin(slot.rotationY) * 0.76,
    y,
    slot.position[2] + Math.cos(slot.rotationY) * 0.76,
  ];
}

export const Resident: React.FC<ResidentProps> = ({
  residentState,
  targetAnchorId,
  worldLayout,
  slots,
  sweaterColor,
  residentPosRef,
}) => {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Mesh>(null);
  const headRef = useRef<THREE.Group>(null);

  // Pivoted upper & lower arms
  const leftUpperArmRef = useRef<THREE.Group>(null);
  const leftForearmRef = useRef<THREE.Group>(null);
  const rightUpperArmRef = useRef<THREE.Group>(null);
  const rightForearmRef = useRef<THREE.Group>(null);

  // Pivoted thighs & shins
  const leftThighRef = useRef<THREE.Group>(null);
  const leftShinRef = useRef<THREE.Group>(null);
  const rightThighRef = useRef<THREE.Group>(null);
  const rightShinRef = useRef<THREE.Group>(null);

  // Contextual props
  const bookRef = useRef<THREE.Group>(null);
  const mugRef = useRef<THREE.Group>(null);

  const lastLayoutRef = useRef<WorldLayout>(worldLayout);
  const prevStateRef = useRef<ResidentState>(residentState);
  const carryMugRef = useRef(false);

  const targetAnchor = useMemo(
    () =>
      worldLayout.anchors.find((a) => a.id === targetAnchorId) ??
      worldLayout.anchors[0],
    [worldLayout, targetAnchorId],
  );

  const navState = useRef({
    pos: new THREE.Vector3(
      targetAnchor.position[0],
      targetAnchor.position[1],
      targetAnchor.position[2],
    ),
    rotY: targetAnchor.rotationY,
    path: [targetAnchor.position] as [number, number, number][],
    pathIndex: 0,
    isWalking: false,
  });

  // Track carried ceramic mug when transitioning from BREW_DRINK directly to READ or WINDOW_GAZE
  useEffect(() => {
    const prev = prevStateRef.current;
    if (residentState === 'BREW_DRINK') {
      carryMugRef.current = true;
    } else if (
      prev === 'BREW_DRINK' &&
      (residentState === 'READ' || residentState === 'WINDOW_GAZE')
    ) {
      carryMugRef.current = true;
    } else if (residentState !== 'READ' && residentState !== 'WINDOW_GAZE') {
      carryMugRef.current = false;
    } else if (prev !== residentState && prev !== 'BREW_DRINK') {
      carryMugRef.current = false;
    }
    prevStateRef.current = residentState;
  }, [residentState]);

  useEffect(() => {
    const nav = navState.current;
    if (lastLayoutRef.current !== worldLayout) {
      lastLayoutRef.current = worldLayout;
      nav.pos.set(
        targetAnchor.position[0],
        targetAnchor.position[1],
        targetAnchor.position[2],
      );
      nav.rotY = targetAnchor.rotationY;
      nav.path = [targetAnchor.position];
      nav.pathIndex = 0;
      residentPosRef.current.copy(nav.pos);
      return;
    }

    const fromPos: [number, number, number] = [nav.pos.x, nav.pos.y, nav.pos.z];
    const currentRoom = findRoomAtPosition(worldLayout, fromPos);
    const computed = findPath(
      worldLayout,
      fromPos,
      targetAnchor.id,
      currentRoom?.id,
    );
    nav.path = computed.length > 0 ? computed : [targetAnchor.position];
    nav.pathIndex = 0;
  }, [worldLayout, targetAnchor, residentPosRef]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1);
    const t = clock.getElapsedTime();
    const nav = navState.current;

    const currentTarget =
      nav.path[Math.min(nav.pathIndex, nav.path.length - 1)] ??
      targetAnchor.position;

    const dx = currentTarget[0] - nav.pos.x;
    const dz = currentTarget[2] - nav.pos.z;
    const dist = Math.hypot(dx, dz);

    const isFinalPoint = nav.pathIndex >= nav.path.length - 1;
    const arrived = isFinalPoint && dist < 0.08;

    if (!isFinalPoint && dist < 0.24) {
      nav.pathIndex += 1;
    }

    nav.isWalking = !arrived;

    if (!arrived && dist > 0.01) {
      const speed = 1.95;
      const step = Math.min(dist, speed * dt);
      nav.pos.x += (dx / dist) * step;
      nav.pos.z += (dz / dist) * step;
      nav.pos.y = THREE.MathUtils.lerp(nav.pos.y, 0, Math.min(1, dt * 10));
      const walkYaw = Math.atan2(dx, dz);
      nav.rotY = lerpAngle(nav.rotY, walkYaw, Math.min(1, dt * 7.5));
    } else {
      nav.pos.x = THREE.MathUtils.lerp(
        nav.pos.x,
        targetAnchor.position[0],
        Math.min(1, dt * 10),
      );
      nav.pos.z = THREE.MathUtils.lerp(
        nav.pos.z,
        targetAnchor.position[2],
        Math.min(1, dt * 10),
      );
      nav.pos.y = THREE.MathUtils.lerp(
        nav.pos.y,
        targetAnchor.position[1],
        Math.min(1, dt * 10),
      );
      nav.rotY = lerpAngle(
        nav.rotY,
        targetAnchor.rotationY,
        Math.min(1, dt * 7),
      );
    }

    residentPosRef.current.copy(nav.pos);

    if (rootRef.current) {
      rootRef.current.position.copy(nav.pos);
      rootRef.current.rotation.y = nav.rotY;
    }

    const body = bodyRef.current;
    const torso = torsoRef.current;
    const head = headRef.current;
    const lArm = leftUpperArmRef.current;
    const lForearm = leftForearmRef.current;
    const rArm = rightUpperArmRef.current;
    const rForearm = rightForearmRef.current;
    const lThigh = leftThighRef.current;
    const lShin = leftShinRef.current;
    const rThigh = rightThighRef.current;
    const rShin = rightShinRef.current;
    const book = bookRef.current;
    const mug = mugRef.current;

    if (
      !body ||
      !torso ||
      !head ||
      !lArm ||
      !lForearm ||
      !rArm ||
      !rForearm ||
      !lThigh ||
      !lShin ||
      !rThigh ||
      !rShin
    ) {
      return;
    }

    let bodyY = 0;
    let bodyZ = 0;
    let bodyRotX = 0;
    let bodyRotZ = 0;
    let torsoScaleZ = 1;
    let headRotX = 0;
    let headRotY = 0;

    let lArmRotX = 0;
    let lArmRotZ = 0.08;
    let lForearmRotX = -0.12;
    let rArmRotX = 0;
    let rArmRotZ = -0.08;
    let rForearmRotX = -0.12;

    let lThighRotX = 0;
    let lShinRotX = 0;
    let rThighRotX = 0;
    let rShinRotX = 0;

    let showBook = false;
    let showMug = false;

    if (nav.isWalking) {
      const stride = t * 9.0;
      const swing = Math.sin(stride);
      bodyY = Math.abs(swing) * 0.042;
      lThighRotX = swing * 0.56;
      rThighRotX = -swing * 0.56;
      lShinRotX = Math.max(0, -swing * 0.55);
      rShinRotX = Math.max(0, swing * 0.55);

      lArmRotX = -swing * 0.44;
      lForearmRotX = -0.22;
      if (carryMugRef.current) {
        // Hold carried mug steady while walking
        rArmRotX = -0.45;
        rForearmRotX = -0.82;
        showMug = true;
      } else {
        rArmRotX = swing * 0.44;
        rForearmRotX = -0.22;
      }
    } else {
      switch (residentState) {
        case 'SLEEP': {
          bodyY = 0.14;
          bodyRotX = -Math.PI / 2;
          torsoScaleZ = 1 + Math.sin(t * 1.35) * 0.045;
          lArmRotZ = 0.14;
          rArmRotZ = -0.14;
          lForearmRotX = -0.15;
          rForearmRotX = -0.15;
          break;
        }
        case 'READ': {
          bodyY = -0.18;
          bodyZ = -0.04;
          lThighRotX = -1.42;
          rThighRotX = -1.42;
          lShinRotX = 1.42;
          rShinRotX = 1.42;
          lArmRotX = -0.58;
          lArmRotZ = -0.18;
          lForearmRotX = -0.68;
          rArmRotX = -0.58;
          rArmRotZ = 0.18;
          rForearmRotX = -0.68;
          headRotX = 0.28 + Math.sin(t * 1.05) * 0.04;
          headRotY = Math.sin(t * 0.6) * 0.08;
          showBook = true;
          showMug = carryMugRef.current;
          break;
        }
        case 'WATCH_TV': {
          bodyY = -0.19;
          bodyZ = -0.05;
          bodyRotX = -0.14;
          lThighRotX = -1.4;
          rThighRotX = -1.4;
          lShinRotX = 1.4;
          rShinRotX = 1.4;
          lArmRotX = -0.28;
          lForearmRotX = -0.45;
          rArmRotX = -0.28;
          rForearmRotX = -0.45;
          headRotX = -0.04 + Math.sin(t * 0.85) * 0.03;
          headRotY = Math.sin(t * 0.45) * 0.06;
          break;
        }
        case 'EAT': {
          bodyY = -0.16;
          bodyZ = -0.04;
          lThighRotX = -1.42;
          rThighRotX = -1.42;
          lShinRotX = 1.42;
          rShinRotX = 1.42;
          lArmRotX = -0.42;
          lForearmRotX = -0.55;
          rArmRotX = -0.52 + Math.sin(t * 2.6) * 0.14;
          rForearmRotX = -0.82 + Math.sin(t * 2.6) * 0.26;
          headRotX = 0.16 + Math.sin(t * 2.6) * 0.05;
          break;
        }
        case 'COOK': {
          bodyY = Math.abs(Math.sin(t * 2.5)) * 0.018;
          rArmRotX = -0.54 + Math.sin(t * 3.4) * 0.16;
          rArmRotZ = -0.14 + Math.cos(t * 3.4) * 0.1;
          rForearmRotX = -0.58;
          lArmRotX = -0.28;
          lForearmRotX = -0.35;
          headRotX = 0.14;
          break;
        }
        case 'BREW_DRINK': {
          bodyY = Math.sin(t * 1.8) * 0.01;
          rArmRotX = -0.48 + Math.sin(t * 2.1) * 0.08;
          rForearmRotX = -0.75;
          lArmRotX = -0.22;
          lForearmRotX = -0.35;
          headRotX = 0.12;
          showMug = true;
          break;
        }
        case 'STRETCH': {
          const reach = 0.5 + 0.5 * Math.sin(t * 1.45);
          bodyY = reach * 0.04;
          bodyRotZ = Math.sin(t * 0.85) * 0.09;
          lArmRotX = -2.25 - reach * 0.35;
          rArmRotX = -2.25 - reach * 0.35;
          lArmRotZ = 0.26;
          rArmRotZ = -0.26;
          lForearmRotX = -0.18;
          rForearmRotX = -0.18;
          headRotX = -0.14 * reach;
          break;
        }
        case 'WINDOW_GAZE': {
          bodyY = Math.sin(t * 1.2) * 0.01;
          bodyRotZ = Math.sin(t * 0.55) * 0.03;
          lArmRotX = -0.15;
          lForearmRotX = -0.2;
          if (carryMugRef.current) {
            rArmRotX = -0.48;
            rForearmRotX = -0.82 + Math.sin(t * 1.4) * 0.06;
            showMug = true;
          } else {
            rArmRotX = -0.15;
            rForearmRotX = -0.2;
          }
          headRotY = Math.sin(t * 0.5) * 0.18;
          headRotX = -0.05;
          break;
        }
      }
    }

    const k = Math.min(1, dt * 10);
    body.position.y = THREE.MathUtils.lerp(body.position.y, bodyY, k);
    body.position.z = THREE.MathUtils.lerp(body.position.z, bodyZ, k);
    body.rotation.x = THREE.MathUtils.lerp(body.rotation.x, bodyRotX, k);
    body.rotation.z = THREE.MathUtils.lerp(body.rotation.z, bodyRotZ, k);
    torso.scale.z = THREE.MathUtils.lerp(torso.scale.z, torsoScaleZ, k);

    head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, headRotX, k);
    head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, headRotY, k);

    lArm.rotation.x = THREE.MathUtils.lerp(lArm.rotation.x, lArmRotX, k);
    lArm.rotation.z = THREE.MathUtils.lerp(lArm.rotation.z, lArmRotZ, k);
    lForearm.rotation.x = THREE.MathUtils.lerp(lForearm.rotation.x, lForearmRotX, k);

    rArm.rotation.x = THREE.MathUtils.lerp(rArm.rotation.x, rArmRotX, k);
    rArm.rotation.z = THREE.MathUtils.lerp(rArm.rotation.z, rArmRotZ, k);
    rForearm.rotation.x = THREE.MathUtils.lerp(rForearm.rotation.x, rForearmRotX, k);

    lThigh.rotation.x = THREE.MathUtils.lerp(lThigh.rotation.x, lThighRotX, k);
    lShin.rotation.x = THREE.MathUtils.lerp(lShin.rotation.x, lShinRotX, k);
    rThigh.rotation.x = THREE.MathUtils.lerp(rThigh.rotation.x, rThighRotX, k);
    rShin.rotation.x = THREE.MathUtils.lerp(rShin.rotation.x, rShinRotX, k);

    if (book) book.visible = showBook;
    if (mug) mug.visible = showMug;
  });

  const stoveSteamPos = steamOffsetFromSlot(slots.stove, 1.18);
  const counterSteamPos = steamOffsetFromSlot(slots.counter, 1.05);

  return (
    <group>
      {/* Stove simmering steam + pan cue */}
      <RisingSteam position={stoveSteamPos} active={residentState === 'COOK'} />
      <RisingSteam
        position={counterSteamPos}
        active={residentState === 'BREW_DRINK'}
      />

      {residentState === 'COOK' && (
        <mesh
          castShadow
          position={[
            stoveSteamPos[0],
            1.02,
            stoveSteamPos[2],
          ]}
        >
          <cylinderGeometry args={[0.17, 0.15, 0.08, 12]} />
          <meshStandardMaterial color="#b96439" roughness={0.4} metalness={0.5} />
        </mesh>
      )}

      {/* Elliot Articulated Character Rig */}
      <group ref={rootRef}>
        <group ref={bodyRef}>
          {/* Left Articulated Leg (Thigh + Shin) */}
          <group ref={leftThighRef} position={[-0.085, 0.43, 0]}>
            <mesh castShadow position={[0, -0.1, 0]}>
              <capsuleGeometry args={[0.056, 0.14, 6, 10]} />
              <meshStandardMaterial color="#3c4657" roughness={0.85} />
            </mesh>
            <group ref={leftShinRef} position={[0, -0.2, 0]}>
              <mesh castShadow position={[0, -0.09, 0]}>
                <capsuleGeometry args={[0.05, 0.14, 6, 10]} />
                <meshStandardMaterial color="#343d4d" roughness={0.85} />
              </mesh>
              <mesh castShadow position={[0, -0.2, 0.03]}>
                <boxGeometry args={[0.095, 0.055, 0.15]} />
                <meshStandardMaterial color="#593f32" roughness={0.85} />
              </mesh>
            </group>
          </group>

          {/* Right Articulated Leg (Thigh + Shin) */}
          <group ref={rightThighRef} position={[0.085, 0.43, 0]}>
            <mesh castShadow position={[0, -0.1, 0]}>
              <capsuleGeometry args={[0.056, 0.14, 6, 10]} />
              <meshStandardMaterial color="#3c4657" roughness={0.85} />
            </mesh>
            <group ref={rightShinRef} position={[0, -0.2, 0]}>
              <mesh castShadow position={[0, -0.09, 0]}>
                <capsuleGeometry args={[0.05, 0.14, 6, 10]} />
                <meshStandardMaterial color="#343d4d" roughness={0.85} />
              </mesh>
              <mesh castShadow position={[0, -0.2, 0.03]}>
                <boxGeometry args={[0.095, 0.055, 0.15]} />
                <meshStandardMaterial color="#593f32" roughness={0.85} />
              </mesh>
            </group>
          </group>

          {/* Cozy Sweater Torso */}
          <mesh ref={torsoRef} castShadow receiveShadow position={[0, 0.66, 0]}>
            <capsuleGeometry args={[0.165, 0.28, 8, 14]} />
            <meshStandardMaterial color={sweaterColor} roughness={0.88} />
          </mesh>

          {/* Left Articulated Arm (Upper + Forearm) */}
          <group ref={leftUpperArmRef} position={[-0.21, 0.78, 0]}>
            <mesh castShadow position={[0, -0.08, 0]}>
              <capsuleGeometry args={[0.046, 0.11, 6, 10]} />
              <meshStandardMaterial color={sweaterColor} roughness={0.88} />
            </mesh>
            <group ref={leftForearmRef} position={[0, -0.16, 0]}>
              <mesh castShadow position={[0, -0.07, 0]}>
                <capsuleGeometry args={[0.04, 0.1, 6, 10]} />
                <meshStandardMaterial color={sweaterColor} roughness={0.88} />
              </mesh>
              <mesh castShadow position={[0, -0.14, 0]}>
                <sphereGeometry args={[0.044, 10, 10]} />
                <meshStandardMaterial color="#f0c4a8" roughness={0.75} />
              </mesh>
            </group>
          </group>

          {/* Right Articulated Arm (Upper + Forearm + Carried Mug) */}
          <group ref={rightUpperArmRef} position={[0.21, 0.78, 0]}>
            <mesh castShadow position={[0, -0.08, 0]}>
              <capsuleGeometry args={[0.046, 0.11, 6, 10]} />
              <meshStandardMaterial color={sweaterColor} roughness={0.88} />
            </mesh>
            <group ref={rightForearmRef} position={[0, -0.16, 0]}>
              <mesh castShadow position={[0, -0.07, 0]}>
                <capsuleGeometry args={[0.04, 0.1, 6, 10]} />
                <meshStandardMaterial color={sweaterColor} roughness={0.88} />
              </mesh>
              <mesh castShadow position={[0, -0.14, 0]}>
                <sphereGeometry args={[0.044, 10, 10]} />
                <meshStandardMaterial color="#f0c4a8" roughness={0.75} />
              </mesh>

              {/* Steaming Ceramic Mug in Right Hand */}
              <group ref={mugRef} position={[0, -0.14, 0.06]} rotation={[0.9, 0, 0]} visible={false}>
                <mesh castShadow>
                  <cylinderGeometry args={[0.042, 0.038, 0.08, 10]} />
                  <meshStandardMaterial color="#f4efe6" roughness={0.45} />
                </mesh>
                <mesh position={[0, 0.036, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <circleGeometry args={[0.036, 10]} />
                  <meshStandardMaterial color="#5e3e29" roughness={0.35} />
                </mesh>
                <RisingSteam position={[0, 0.05, 0]} active />
              </group>
            </group>
          </group>

          {/* Open Paperback Book Prop held during READ */}
          <group
            ref={bookRef}
            position={[0, 0.62, 0.28]}
            rotation={[0.45, 0, 0]}
            visible={false}
          >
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
            <mesh castShadow position={[0, 0.035, -0.025]}>
              <sphereGeometry
                args={[0.162, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.62]}
              />
              <meshStandardMaterial color="#3c2a24" roughness={0.86} />
            </mesh>
            <mesh castShadow position={[0, 0.09, -0.14]}>
              <sphereGeometry args={[0.072, 12, 12]} />
              <meshStandardMaterial color="#3c2a24" roughness={0.86} />
            </mesh>
            <mesh position={[-0.052, 0.01, 0.14]}>
              <sphereGeometry args={[0.016, 8, 8]} />
              <meshStandardMaterial color="#231c1a" roughness={0.3} />
            </mesh>
            <mesh position={[0.052, 0.01, 0.14]}>
              <sphereGeometry args={[0.016, 8, 8]} />
              <meshStandardMaterial color="#231c1a" roughness={0.3} />
            </mesh>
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
