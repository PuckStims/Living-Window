import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { SunEnvironment } from '../engine/types';

interface SkyAndLightingProps {
  env: SunEnvironment;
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
    const r = 46;
    arr[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    arr[i * 3 + 1] = r * Math.cos(phi) + 4;
    arr[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  return arr;
}

const STAR_POSITIONS = createStarPositions(240);

export const SkyAndLighting: React.FC<SkyAndLightingProps> = ({ env }) => {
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

  return (
    <>
      <color attach="background" args={[env.skyHorizonColor]} />
      <fog attach="fog" args={[env.skyHorizonColor, 26, 58]} />

      {/* Smooth atmospheric gradient sky dome */}
      <mesh scale={[-1, 1, 1]}>
        <sphereGeometry args={[52, 24, 16]} />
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
                ? mix(horizonColor, topColor, pow(clamp(h, 0.0, 1.0), 0.6))
                : mix(horizonColor, bottomColor, pow(clamp(-h, 0.0, 1.0), 0.7));
              gl_FragColor = vec4(col, 1.0);
            }
          `}
        />
      </mesh>

      {/* Subtle twinkling starfield at twilight & night */}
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
            size={0.22}
            transparent
            opacity={Math.min(0.85, env.nightFactor * 0.9)}
            sizeAttenuation
          />
        </points>
      )}

      {/* Ambient & hemisphere sky-bounce lighting */}
      <ambientLight color={env.ambientColor} intensity={env.ambientIntensity} />
      <hemisphereLight
        args={[env.skyTopColor, env.skyBottomColor, 0.25 + (1 - env.nightFactor) * 0.25]}
      />

      {/* Primary real-time SunCalc Directional Light with soft shadows */}
      {env.sunIntensity > 0.01 && (
        <directionalLight
          castShadow
          position={env.sunPosition}
          color={env.sunColor}
          intensity={env.sunIntensity}
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0004}
          shadow-normalBias={0.025}
          shadow-camera-near={2}
          shadow-camera-far={44}
          shadow-camera-left={-9}
          shadow-camera-right={9}
          shadow-camera-top={9}
          shadow-camera-bottom={-9}
        />
      )}

      {/* Cool Indigo Moonlight at Night */}
      {env.moonIntensity > 0.01 && (
        <directionalLight
          castShadow
          position={env.moonPosition}
          color="#89a8de"
          intensity={env.moonIntensity}
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0005}
          shadow-camera-near={2}
          shadow-camera-far={40}
          shadow-camera-left={-8}
          shadow-camera-right={8}
          shadow-camera-top={8}
          shadow-camera-bottom={-8}
        />
      )}
    </>
  );
};
