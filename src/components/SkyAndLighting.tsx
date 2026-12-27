import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { SunEnvironment, WeatherData } from '../engine/types';

interface SkyAndLightingProps {
  env: SunEnvironment;
  weather: WeatherData;
}

function createStarPositions(count: number): Float32Array {
  const arr = new Float32Array(count * 3);
  let seed = 42197;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < count; i++) {
    const theta = nextRand() * Math.PI * 2;
    const phi = nextRand() * Math.PI * 0.44;
    const r = 108;
    arr[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    arr[i * 3 + 1] = r * Math.cos(phi) + 6;
    arr[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  return arr;
}

const STAR_POSITIONS = createStarPositions(260);

export const SkyAndLighting: React.FC<SkyAndLightingProps> = ({
  env,
  weather,
}) => {
  const skyUniforms = useMemo(
    () => ({
      topColor: { value: new THREE.Color('#131d38') },
      horizonColor: { value: new THREE.Color('#2b3556') },
      bottomColor: { value: new THREE.Color('#10182b') },
    }),
    [],
  );

  useEffect(() => {
    skyUniforms.topColor.value.set(env.skyTopColor);
    skyUniforms.horizonColor.value.set(env.skyHorizonColor);
    skyUniforms.bottomColor.value.set(env.skyBottomColor);
  }, [skyUniforms, env.skyTopColor, env.skyHorizonColor, env.skyBottomColor]);

  const useSunLight = env.altitudeDeg >= -1;
  const activePosition = useSunLight ? env.sunPosition : env.moonPosition;
  const activeColor = useSunLight ? env.sunColor : '#89a8de';
  const activeIntensity = useSunLight ? env.sunIntensity : env.moonIntensity;

  // Slightly closer misty fog during overcast, rain, or snow
  const isMisty =
    weather.isRaining || weather.isSnowing || weather.cloudCover > 70;
  const fogNear = isMisty ? 24 : 34;
  const fogFar = isMisty ? 78 : 105;

  return (
    <>
      <color attach="background" args={[env.skyHorizonColor]} />
      <fog attach="fog" args={[env.skyHorizonColor, fogNear, fogFar]} />

      {/* Atmospheric gradient sky dome beyond fog far plane */}
      <mesh scale={[-1, 1, 1]}>
        <sphereGeometry args={[124, 28, 18]} />
        <shaderMaterial
          side={THREE.BackSide}
          depthWrite={false}
          uniforms={skyUniforms}
          vertexShader={`
            varying vec3 vWorldPosition;
            void main() {
              vec4 worldPosition = modelMatrix * vec4(position, 1.0);
              vWorldPosition = worldPosition.xyz;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `}
          fragmentShader={`
            uniform vec3 topColor;
            uniform vec3 horizonColor;
            uniform vec3 bottomColor;
            varying vec3 vWorldPosition;
            void main() {
              float h = normalize(vWorldPosition).y;
              vec3 col = h >= 0.0
                ? mix(horizonColor, topColor, pow(clamp(h, 0.0, 1.0), 0.58))
                : mix(horizonColor, bottomColor, pow(clamp(-h, 0.0, 1.0), 0.72));
              gl_FragColor = vec4(col, 1.0);
            }
          `}
        />
      </mesh>

      {/* Subtle starfield unaffected by fog */}
      {env.nightFactor > 0.08 && (
        <points>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              args={[STAR_POSITIONS, 3]}
            />
          </bufferGeometry>
          <pointsMaterial
            color="#eef4ff"
            size={0.45}
            transparent
            opacity={Math.min(0.85, env.nightFactor * 0.9)}
            sizeAttenuation
            fog={false}
          />
        </points>
      )}

      {/* Ambient & hemisphere sky-bounce lighting */}
      <ambientLight color={env.ambientColor} intensity={env.ambientIntensity} />
      <hemisphereLight
        args={[
          env.skyTopColor,
          env.skyBottomColor,
          0.25 + (1 - env.nightFactor) * 0.25,
        ]}
      />

      {/* Single active shadow-casting DirectionalLight covering home & grounds */}
      {activeIntensity > 0.005 && (
        <directionalLight
          castShadow
          position={activePosition}
          color={activeColor}
          intensity={activeIntensity}
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0004}
          shadow-normalBias={0.03}
          shadow-camera-near={1}
          shadow-camera-far={60}
          shadow-camera-left={-16}
          shadow-camera-right={16}
          shadow-camera-top={16}
          shadow-camera-bottom={-16}
        />
      )}
    </>
  );
};
