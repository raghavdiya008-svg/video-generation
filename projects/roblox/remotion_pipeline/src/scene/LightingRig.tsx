import React from 'react';
import { useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';

export type LightingPreset = 'cozy_sunset' | 'marble_hall' | 'forest_day' | 'night_camp';

export interface LightingRigProps {
  preset: LightingPreset;
  frame: number;
  campfirePos?: [number, number, number];
  magicLight?: { color: string; intensity: number; position: [number, number, number] } | null;
}

const SKY_DOME_COLOR: Record<LightingPreset, string> = {
  cozy_sunset: '#3e2929',
  marble_hall: '#d5dfed',
  forest_day: '#92c0e6',
  night_camp: '#111d36',
};

const EXPOSURE: Record<LightingPreset, number> = {
  cozy_sunset: 1.0,
  marble_hall: 0.88,
  forest_day: 0.96,
  night_camp: 1.06,
};

/**
 * Reusable per-scene Lighting & Atmosphere Preset System (Engine v2):
 * - 4 distinct presets: cozy_sunset, marble_hall, forest_day, night_camp
 * - Offline procedural <Environment> with <Lightformer> studio/sky panels (no external HDRI!)
 * - Clean PCFSoftShadowMap (2048x2048, shadow-bias=-0.0004) + ACES Filmic exposure per preset
 */
export const LightingRig: React.FC<LightingRigProps> = ({
  preset,
  frame,
  campfirePos = [0, 0.9, 1.4],
  magicLight = null,
}) => {
  const { gl } = useThree();
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  gl.toneMappingExposure = EXPOSURE[preset];

  // Deterministic campfire flicker driven strictly by useCurrentFrame()!
  const flicker =
    1.0 +
    0.18 * Math.sin(frame * 0.57) +
    0.12 * Math.cos(frame * 1.13 + 0.8) +
    0.08 * Math.sin(frame * 2.11);

  return (
    <group>
      {/* Solid BackSide sky dome so N8AO / EffectComposer never drops background to black! */}
      <mesh>
        <sphereGeometry args={[85, 24, 16]} />
        <meshBasicMaterial color={SKY_DOME_COLOR[preset]} side={THREE.BackSide} depthWrite={false} />
      </mesh>
      {/* Offline procedural IBL environment so metallic trim, hair & beveled limbs catch rich reflections! */}
      <Environment resolution={256} frames={1} environmentIntensity={preset === 'night_camp' ? 0.38 : preset === 'marble_hall' ? 0.48 : 0.54}>
        {preset === 'cozy_sunset' && (
          <>
            <Lightformer form="rect" intensity={3.2} color="#ffaa5c" position={[-8, 6, 4]} rotation={[0, Math.PI / 2, 0]} scale={[12, 8, 1]} />
            <Lightformer form="ring" intensity={1.1} color="#8ba8d8" position={[0, 10, 0]} rotation={[Math.PI / 2, 0, 0]} scale={16} />
            <Lightformer form="rect" intensity={0.9} color="#ffd0a0" position={[0, 2, 10]} scale={[14, 6, 1]} />
          </>
        )}
        {preset === 'marble_hall' && (
          <>
            <Lightformer form="rect" intensity={2.6} color="#ffffff" position={[0, 12, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[20, 20, 1]} />
            <Lightformer form="rect" intensity={1.8} color="#dde8ff" position={[10, 6, 6]} rotation={[0, -Math.PI / 2, 0]} scale={[14, 8, 1]} />
            <Lightformer form="rect" intensity={1.6} color="#fff4e4" position={[-10, 6, 4]} rotation={[0, Math.PI / 2, 0]} scale={[14, 8, 1]} />
          </>
        )}
        {preset === 'forest_day' && (
          <>
            <Lightformer form="ring" intensity={2.0} color="#cfe8ff" position={[0, 12, 0]} rotation={[Math.PI / 2, 0, 0]} scale={18} />
            <Lightformer form="circle" intensity={3.0} color="#fff0c8" position={[-8, 10, 8]} scale={5} />
            <Lightformer form="rect" intensity={0.8} color="#6ca368" position={[0, -4, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[24, 24, 1]} />
          </>
        )}
        {preset === 'night_camp' && (
          <>
            <Lightformer form="circle" intensity={2.1} color="#9bc4ff" position={[8, 12, -10]} scale={6} />
            <Lightformer form="rect" intensity={1.4} color="#ff8e38" position={[0, 1, 4]} scale={[6, 4, 1]} />
            <Lightformer form="ring" intensity={0.55} color="#283d66" position={[0, 10, 0]} rotation={[Math.PI / 2, 0, 0]} scale={18} />
          </>
        )}
      </Environment>

      {/* Preset A: Cozy Sunset (golden sunlight through window + subtle god-ray shafts + cool shadow fill) */}
      {preset === 'cozy_sunset' && (
        <>
          <color attach="background" args={['#2b1e22']} />
          <fog attach="fog" args={['#3f2a2a', 18, 46]} />
          <hemisphereLight args={['#ffd7a8', '#424966', 0.65]} />
          <directionalLight
            position={[-12, 10, 8]}
            intensity={2.4}
            color="#ffad5e"
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14}
            shadow-camera-near={1} shadow-camera-far={44}
            shadow-bias={-0.0004}
            shadow-normalBias={0.04}
            shadow-radius={4}
          />
          <directionalLight position={[10, 7, -10]} intensity={0.95} color="#7ea8ff" />
          {/* Soft warm god-ray light shafts streaming from left window */}
          <group position={[-4.5, 5.2, -1.8]} rotation={[0, 0.25, -0.52]}>
            {[0, 1.8, 3.4].map((ox, i) => (
              <mesh key={i} position={[ox, 0, -i * 0.6]}>
                <planeGeometry args={[1.65, 13.5]} />
                <meshBasicMaterial
                  color="#ffc278"
                  transparent
                  opacity={0.065}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                  side={THREE.DoubleSide}
                />
              </mesh>
            ))}
          </group>
        </>
      )}

      {/* Preset B: Marble Hall (high-key neutral daylight, crisp specular sheen, soft shadows) */}
      {preset === 'marble_hall' && (
        <>
          <color attach="background" args={['#cfd8e6']} />
          <fog attach="fog" args={['#dce3ee', 20, 56]} />
          <hemisphereLight args={['#f4f7fc', '#b4becb', 1.1]} />
          <directionalLight
            position={[9, 18, 12]}
            intensity={1.38}
            color="#fffcf5"
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-camera-left={-16} shadow-camera-right={16} shadow-camera-top={16} shadow-camera-bottom={-16}
            shadow-camera-near={1} shadow-camera-far={52}
            shadow-bias={-0.0004}
            shadow-normalBias={0.03}
            shadow-radius={3.5}
          />
          <directionalLight position={[-10, 10, -12]} intensity={0.68} color="#cce0ff" />
        </>
      )}

      {/* Preset C: Forest Day (dappled sun key, green ground bounce, warm sun rim, light haze) */}
      {preset === 'forest_day' && (
        <>
          <color attach="background" args={['#8fbce0']} />
          <fog attach="fog" args={['#b4d2e6', 20, 62]} />
          <hemisphereLight args={['#cbe5ff', '#4b7a4c', 1.0]} />
          <directionalLight
            position={[-10, 18, 10]}
            intensity={2.2}
            color="#fff2d0"
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-camera-left={-16} shadow-camera-right={16} shadow-camera-top={16} shadow-camera-bottom={-16}
            shadow-camera-near={1} shadow-camera-far={52}
            shadow-bias={-0.0004}
            shadow-normalBias={0.04}
            shadow-radius={4}
          />
          <directionalLight position={[12, 9, -12]} intensity={1.15} color="#ffd89e" />
        </>
      )}

      {/* Preset D: Night Camp (cool blue moonlight + dark fog + flickering orange campfire + dynamic magic light) */}
      {preset === 'night_camp' && (
        <>
          <color attach="background" args={['#0d1629']} />
          <fog attach="fog" args={['#111c33', 14, 42]} />
          <hemisphereLight args={['#6e98d8', '#2a2220', 0.55]} />
          <directionalLight
            position={[10, 16, -12]}
            intensity={1.55}
            color="#9bc4ff"
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-camera-left={-15} shadow-camera-right={15} shadow-camera-top={15} shadow-camera-bottom={-15}
            shadow-camera-near={1} shadow-camera-far={48}
            shadow-bias={-0.0004}
            shadow-normalBias={0.04}
            shadow-radius={4}
          />
          {/* Subtle front cool readability fill */}
          <directionalLight position={[-6, 6, 14]} intensity={0.45} color="#b8d2ff" />
          {/* Flickering warm orange campfire illuminating nearby characters from BELOW! */}
          <pointLight
            position={campfirePos}
            color="#ff8430"
            intensity={28 * flicker}
            distance={18}
            decay={1.6}
          />
          {magicLight && magicLight.intensity > 0.05 && (
            <pointLight
              position={magicLight.position}
              color={magicLight.color}
              intensity={magicLight.intensity}
              distance={20}
              decay={1.5}
            />
          )}
        </>
      )}
    </group>
  );
};
