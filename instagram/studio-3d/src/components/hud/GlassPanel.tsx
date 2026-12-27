import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import {
  COLORS,
  SENTIMENT_PALETTE,
  SPRING_CONFIGS,
  rgba,
  type Sentiment,
} from '../../theme/tokens';

export interface GlassPanelProps {
  /** Panel body content. */
  children: React.ReactNode;
  /** Sentiment driving the precision specular accent bar. */
  sentiment?: Sentiment;
  /** Where to place the 2px machined accent edge ('top' | 'left' | 'none'). */
  accentEdge?: 'top' | 'left' | 'none';
  /** Surface density variant ('default' | 'deep' | 'subtle'). */
  variant?: 'default' | 'deep' | 'subtle';
  /** Inner padding (default '28px 32px'). */
  padding?: number | string;
  /** Corner radius in pixels (default 14). */
  borderRadius?: number;
  /** Enable spring entrance reveal (default true). */
  animateIn?: boolean;
  /** Delay frames before entrance animation starts (default 0). */
  delayFrames?: number;
  /** Optional explicit width. */
  width?: number | string;
  /** Optional inline CSS style overrides. */
  style?: React.CSSProperties;
}

/**
 * Multi-Layer Frosted Sovereign Navy Architectural HUD Surface.
 * Features a crisp 1px specular titanium hairline border, precision top/left
 * sentiment edge instrument stripe, and zero heavy SaaS shadows.
 */
export const GlassPanel: React.FC<GlassPanelProps> = ({
  children,
  sentiment = 'neutral',
  accentEdge = 'top',
  variant = 'default',
  padding = '28px 32px',
  borderRadius = 14,
  animateIn = true,
  delayFrames = 0,
  width,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const localFrame = Math.max(0, frame - delayFrames);
  const progress = animateIn
    ? spring({
        frame: localFrame,
        fps,
        config: SPRING_CONFIGS.monolith,
      })
    : 1;

  const opacity = animateIn
    ? interpolate(progress, [0, 0.65], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 1;
  const translateY = animateIn ? interpolate(progress, [0, 1], [24, 0]) : 0;

  const palette = SENTIMENT_PALETTE[sentiment];

  const surfaceBg =
    variant === 'deep'
      ? 'linear-gradient(155deg, rgba(7, 26, 51, 0.88) 0%, rgba(3, 9, 20, 0.92) 100%)'
      : variant === 'subtle'
        ? 'linear-gradient(155deg, rgba(7, 26, 51, 0.52) 0%, rgba(3, 9, 20, 0.66) 100%)'
        : 'linear-gradient(155deg, rgba(11, 34, 66, 0.76) 0%, rgba(3, 9, 20, 0.84) 100%)';

  return (
    <div
      style={{
        position: 'relative',
        width,
        padding,
        borderRadius,
        background: surfaceBg,
        backdropFilter: 'blur(18px)',
        WebkitBackdropFilter: 'blur(18px)',
        border: `1px solid ${rgba('brushedTitanium', 0.16)}`,
        boxShadow: `inset 0 1px 0 ${rgba('brushedTitanium', 0.18)}, 0 20px 44px rgba(3, 9, 20, 0.52)`,
        overflow: 'hidden',
        boxSizing: 'border-box',
        opacity,
        transform: `translateY(${translateY.toFixed(2)}px)`,
        ...style,
      }}
    >
      {/* Precision 2px metallic instrument accent edge */}
      {accentEdge === 'top' && (
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 24,
            right: 24,
            height: 2,
            background: `linear-gradient(90deg, transparent 0%, ${palette.hex} 28%, ${COLORS.bullionGold} 72%, transparent 100%)`,
            opacity: 0.9,
          }}
        />
      )}

      {accentEdge === 'left' && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 18,
            bottom: 18,
            width: 3,
            borderRadius: 2,
            background: `linear-gradient(180deg, ${palette.hex} 0%, ${COLORS.bullionGold} 100%)`,
          }}
        />
      )}

      {children}
    </div>
  );
};
