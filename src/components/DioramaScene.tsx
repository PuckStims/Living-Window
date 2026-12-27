import React from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { SunEnvironment, WeatherData, ResidentState } from '../engine/types';
import type { HomeSkin } from '../skins/types';
import { SkyAndLighting } from './SkyAndLighting';
import { WeatherParticles } from './WeatherParticles';
import { Resident } from './Resident';

interface DioramaSceneProps {
  skin: HomeSkin;
  env: SunEnvironment;
  weather: WeatherData;
  residentState: ResidentState;
  targetSlot: keyof HomeSkin['slots'];
}

export const DioramaScene: React.FC<DioramaSceneProps> = ({
  skin,
  env,
  weather,
  residentState,
  targetSlot,
}) => {
  const SkinScene = skin.SceneComponent;

  return (
    <Canvas
      shadows={{ type: THREE.PCFSoftShadowMap }}
      dpr={[1, 2]}
      camera={{ position: [10.6, 8.7, 10.6], fov: 33, near: 0.1, far: 120 }}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.04 }}
      style={{ width: '100%', height: '100%' }}
    >
      <SkyAndLighting env={env} />

      <group position={[0, -0.5, 0]}>
        <SkinScene
          lampsOn={env.lampsOn}
          sunAltitudeDeg={env.altitudeDeg}
          nightFactor={env.nightFactor}
          weather={weather}
          residentState={residentState}
        />
        <Resident
          residentState={residentState}
          targetSlot={targetSlot}
          slots={skin.slots}
          sweaterColor={skin.palette.primary}
        />
        <WeatherParticles
          isRaining={weather.isRaining}
          isSnowing={weather.isSnowing}
        />
      </group>

      <OrbitControls
        target={[0, 0.75, 0]}
        enablePan={false}
        enableDamping
        dampingFactor={0.055}
        minPolarAngle={Math.PI * 0.18}
        maxPolarAngle={Math.PI * 0.43}
        minAzimuthAngle={Math.PI * 0.06}
        maxAzimuthAngle={Math.PI * 0.44}
        minDistance={8.5}
        maxDistance={21}
      />
    </Canvas>
  );
};
