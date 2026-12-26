import React from 'react';
import { WordCue } from './types';
import { clamp, easeOutBack, lerp } from './math';

export interface CaptionOverlayProps {
  words: WordCue[];
  frame: number;
}

/**
 * Single-word bold white caption overlay with thick black outer stroke (`paintOrder: stroke fill`)
 * and crisp pop-in animation. Mounted OUTSIDE <ThreeCanvas> so selective Bloom never blurs text!
 */
export const CaptionOverlay: React.FC<CaptionOverlayProps> = ({ words, frame }) => {
  const active = words.find((w) => frame >= w.startFrame && frame < w.endFrame);
  if (!active) return null;

  const age = clamp((frame - active.startFrame) / 4);
  const isEmph = Boolean(active.emphasis);
  const scale = lerp(0.76, isEmph ? 1.1 : 1.0, Math.min(isEmph ? 1.15 : 1.05, easeOutBack(age)));

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: '68%',
        transform: 'translateY(-50%)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        pointerEvents: 'none',
        zIndex: 50,
      }}
    >
      <svg width={1080} height={240} viewBox="0 0 1080 240">
        <text
          x={540}
          y={128}
          textAnchor="middle"
          dominantBaseline="central"
          fill={isEmph ? '#ffd43b' : '#ffffff'}
          stroke="#0d0e14"
          strokeWidth={isEmph ? 26 : 22}
          strokeLinejoin="round"
          strokeLinecap="round"
          style={{
            fontFamily: '"Montserrat", "Arial Black", "Impact", sans-serif',
            fontWeight: 900,
            fontSize: 102,
            paintOrder: 'stroke fill',
            transformOrigin: '540px 128px',
            transform: `scale(${scale.toFixed(3)})`,
            filter: 'drop-shadow(0 10px 20px rgba(0,0,0,0.65))',
          }}
        >
          {active.word}
        </text>
      </svg>
    </div>
  );
};
