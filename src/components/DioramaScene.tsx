import React, { useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type {
  FollowTarget,
  PetState,
  ResidentState,
  SunEnvironment,
  WeatherData,
} from '../engine/types';
import type { HomeSkin } from '../skins/types';
import { PetCat } from './PetCat';
import { Resident } from './Resident';
import { SkyAndLighting } from './SkyAndLighting';
import { WeatherParticles } from './WeatherParticles';

interface DioramaSceneProps {
  skin: HomeSkin;
  env: SunEnvironment;
  weather: WeatherData;
  residentState: ResidentState;
  targetAnchorId: string;
  petState: PetState;
  petTargetAnchorId: string;
  petTargetOffset: [number, number];
  ecoMode: boolean;
  followTarget: FollowTarget;
}

const DEFAULT_TARGET = new THREE.Vector3(0, 0.75, 0);

const EcoFrameDriver: React.FC<{ ecoMode: boolean }> = ({ ecoMode }) => {
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => {
    if (!ecoMode) return;
    invalidate();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        invalidate();
      }
    }, 33);
    return () => window.clearInterval(timer);
  }, [ecoMode, invalidate]);

  return null;
};

const CameraFollowDriver: React.FC<{
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  residentPosRef: React.MutableRefObject<THREE.Vector3>;
  petPosRef: React.MutableRefObject<THREE.Vector3>;
  followTarget: FollowTarget;
}> = ({ controlsRef, residentPosRef, petPosRef, followTarget }) => {
  const goalVec = useRef(new THREE.Vector3());

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;
    const dt = Math.min(delta, 0.1);

    if (followTarget === 'resident') {
      goalVec.current.set(
        residentPosRef.current.x,
        residentPosRef.current.y + 0.35,
        residentPosRef.current.z,
      );
    } else if (followTarget === 'pet') {
      goalVec.current.set(
        petPosRef.current.x,
        petPosRef.current.y - 0.15,
        petPosRef.current.z,
      );
    } else {
      goalVec.current.copy(DEFAULT_TARGET);
    }

    controls.target.lerp(goalVec.current, Math.min(1, dt * 4.5));
    controls.update();
  });

  return null;
};

export const DioramaScene: React.FC<DioramaSceneProps> = ({
  skin,
  env,
  weather,
  residentState,
  targetAnchorId,
  petState,
  petTargetAnchorId,
  petTargetOffset,
  ecoMode,
  followTarget,
}) => {
  const SkinScene = skin.SceneComponent;
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const residentPosRef = useRef(new THREE.Vector3(0, 0, 0));
  const petPosRef = useRef(new THREE.Vector3(0.8, 0, -0.4));

  return (
    <Canvas
      shadows={{ type: THREE.PCFSoftShadowMap }}
      frameloop={ecoMode ? 'demand' : 'always'}
      dpr={ecoMode ? 1 : [1, 2]}
      camera={{ position: [12.8, 10.6, 13.4], fov: 34, near: 0.1, far: 190 }}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.04,
      }}
      style={{ width: '100%', height: '100%' }}
    >
      <EcoFrameDriver ecoMode={ecoMode} />
      <SkyAndLighting env={env} weather={weather} />

      <group position={[0, -0.5, 0]}>
        <SkinScene
          lampsOn={env.lampsOn}
          sunAltitudeDeg={env.altitudeDeg}
          nightFactor={env.nightFactor}
          weather={weather}
          residentState={residentState}
          ecoMode={ecoMode}
        />
        <Resident
          residentState={residentState}
          targetAnchorId={targetAnchorId}
          worldLayout={skin.worldLayout}
          slots={skin.slots}
          sweaterColor={skin.palette.primary}
          residentPosRef={residentPosRef}
        />
        <PetCat
          petState={petState}
          targetAnchorId={petTargetAnchorId}
          targetOffset={petTargetOffset}
          worldLayout={skin.worldLayout}
          petPosRef={petPosRef}
        />
        <WeatherParticles
          isRaining={weather.isRaining}
          isSnowing={weather.isSnowing}
        />
      </group>

      <OrbitControls
        ref={controlsRef}
        target={[0, 0.75, 0]}
        enablePan={false}
        enableDamping
        dampingFactor={0.055}
        minPolarAngle={Math.PI * 0.14}
        maxPolarAngle={Math.PI * 0.435}
        minAzimuthAngle={Math.PI * 0.04}
        maxAzimuthAngle={Math.PI * 0.46}
        minDistance={8.5}
        maxDistance={34}
      />
      <CameraFollowDriver
        controlsRef={controlsRef}
        residentPosRef={residentPosRef}
        petPosRef={petPosRef}
        followTarget={followTarget}
      />
    </Canvas>
  );
};
