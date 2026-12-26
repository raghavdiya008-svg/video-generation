import React, { useMemo } from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import { EpisodeData } from './engine/types';
import { evaluateShotFrame } from './engine/shots';
import { NightStage } from './engine/stage';
import { R6Character } from './engine/r6rig';
import { MagicVfx } from './engine/vfx';
import { CaptionOverlay } from './engine/captions';
import { createBakerTorsoTexture, createRogueTorsoTexture } from './engine/textures';

interface SceneInnerProps {
  episode: EpisodeData;
  frame: number;
  fps: number;
}

/** Deterministic camera setter (NO useFrame — pure function of Remotion frame!) */
const CameraRig: React.FC<{
  pos: [number, number, number];
  look: [number, number, number];
  fov: number;
  roll: number;
}> = ({ pos, look, fov, roll }) => {
  const { camera } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(pos[0], pos[1], pos[2]);
  cam.fov = fov;
  cam.up.set(Math.sin(roll), Math.cos(roll), 0);
  cam.lookAt(look[0], look[1], look[2]);
  cam.updateProjectionMatrix();
  return null;
};

const SceneContent: React.FC<SceneInnerProps> = ({ episode, frame, fps }) => {
  const bakerTex = useMemo(() => createBakerTorsoTexture(), []);
  const rogueTex = useMemo(() => createRogueTorsoTexture(), []);

  const shot =
    episode.shots.find((s) => frame >= s.startFrame && frame < s.endFrame) ??
    episode.shots[episode.shots.length - 1];

  const state = evaluateShotFrame(shot, frame, fps);

  return (
    <>
      <CameraRig
        pos={state.cameraPos}
        look={state.cameraLook}
        fov={state.cameraFov}
        roll={state.cameraRoll}
      />

      <NightStage doorOpen={state.doorOpen} showMoon={state.showMoon} />

      <R6Character
        role="baker"
        pose={state.bakerPose}
        torsoTexture={bakerTex}
        skinColor="#ffdcc2"
        torsoColor="#3b4a62"
        sleeveColor="#dcd3c2"
        pantsColor="#2e3545"
        shoeColor="#1c1d26"
        hairColor="#2b211e"
        hairAccent="#45342e"
        irisColor="#ffb838"
        browColor="#261c19"
        eyeGlow={state.eyeGlow}
        snapFlare={state.snapFlare}
      />

      <R6Character
        role="rogue"
        pose={state.roguePose}
        torsoTexture={rogueTex}
        skinColor="#ffdcc2"
        torsoColor="#40394d"
        sleeveColor="#383246"
        pantsColor="#292836"
        shoeColor="#181720"
        hairColor="#2b2b3b"
        hairAccent="#525270"
        irisColor="#ff4c65"
        browColor="#201d28"
        daggerGlow={state.daggerGlow}
      />

      <MagicVfx vfx={shot.vfx} frame={frame} shotStartFrame={shot.startFrame} fps={fps} />

      {/* Selective Bloom: multisampling={0}, mipmapBlur, luminanceThreshold={1.0}
          ONLY HDR additive magic (>1.0, toneMapped={false}) glows; characters stay razor sharp! */}
      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur luminanceThreshold={1.18} intensity={0.46} radius={0.55} />
      </EffectComposer>
    </>
  );
};

export interface RobloxShortProps {
  episode: EpisodeData;
}

export const RobloxShort: React.FC<RobloxShortProps> = ({ episode }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const shot =
    episode.shots.find((s) => frame >= s.startFrame && frame < s.endFrame) ??
    episode.shots[episode.shots.length - 1];
  const state = evaluateShotFrame(shot, frame, fps);

  return (
    <AbsoluteFill style={{ backgroundColor: '#111b30', overflow: 'hidden' }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.04,
          powerPreference: 'high-performance',
        }}
        camera={{ fov: 46, near: 0.25, far: 140, position: [0, 4, 14] }}
      >
        <SceneContent episode={episode} frame={frame} fps={fps} />
      </ThreeCanvas>

      {/* Subtle impact flash overlay */}
      {state.flashOpacity > 0.01 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: '#fff8dc',
            opacity: state.flashOpacity,
            mixBlendMode: 'screen',
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Subtle cinematic vignette */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 56%, rgba(6,10,20,0.44) 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* Crisp DOM SVG caption overlay OUTSIDE <ThreeCanvas> so Bloom never blurs text! */}
      <CaptionOverlay words={episode.words} frame={frame} />

      {/* Master mixed audio (VO + ducked tension music + beat-synced SFX) */}
      <Audio src={staticFile(episode.audioFile)} />
    </AbsoluteFill>
  );
};
