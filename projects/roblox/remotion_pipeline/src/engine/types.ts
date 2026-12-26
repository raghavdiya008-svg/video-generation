export type FaceKey =
  | 'deadpan'
  | 'smirk'
  | 'shocked'
  | 'yelling'
  | 'cocky_grin'
  | 'wincing'
  | 'blink'
  | 'calm_smile';

export type VfxKey =
  | 'none'
  | 'aura_warm'
  | 'kick_spark'
  | 'dagger_glint'
  | 'eye_flash'
  | 'rune_wall'
  | 'rune_trap'
  | 'snap_flare'
  | 'blast_finale';

export type CameraPreset =
  | 'wide_baker'
  | 'cu_baker'
  | 'low_baker_aura'
  | 'wide_alley_moon'
  | 'low_rogue_kick'
  | 'cu_rogue'
  | 'two_shot_standoff'
  | 'cu_baker_dutch'
  | 'hero_runes_wide'
  | 'low_rogue_trapped'
  | 'cu_baker_hero'
  | 'cu_rogue_shock'
  | 'high_trap_reveal'
  | 'cu_baker_snap'
  | 'finale_blast';

export interface WordCue {
  word: string;
  start: number;
  end: number;
  startFrame: number;
  endFrame: number;
  emphasis?: boolean;
}

export interface ShotSpec {
  id: string;
  startFrame: number;
  endFrame: number;
  camera: CameraPreset;
  bakerFace: FaceKey;
  rogueFace: FaceKey;
  rogueVisible: boolean;
  vfx: VfxKey;
  shake: number;
}

export interface SfxCue {
  frame: number;
  kind: string;
  gain: number;
}

export interface EpisodeData {
  id: string;
  title: string;
  fps: number;
  width: number;
  height: number;
  durationSec: number;
  durationInFrames: number;
  audioFile: string;
  words: WordCue[];
  shots: ShotSpec[];
  sfx: SfxCue[];
}

export interface RigPose {
  position: [number, number, number];
  yaw?: number;
  lean?: number;
  roll?: number;
  squash?: number;
  armL?: [number, number, number]; // [swingX, spreadZ, twistY] in radians
  armR?: [number, number, number];
  legL?: [number, number, number];
  legR?: [number, number, number];
  head?: [number, number, number];
  face: FaceKey;
  visible?: boolean;
}
