import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import {
  COLORS,
  SENTIMENT_PALETTE,
  SPRING_CONFIGS,
  TYPOGRAPHY,
  loadStudioFonts,
  sentimentFromValue,
  type SpringPresetKey,
} from '../../theme/tokens';

export interface TelemetryOdometerProps {
  /** Target numeric value to roll toward. */
  value: number;
  /** Starting numeric value (default 0). */
  from?: number;
  /** Prefix placed before the formatted numeral (e.g. '$'). */
  prefix?: string;
  /** Suffix placed after the formatted numeral (e.g. '%', ' pips'). */
  suffix?: string;
  /** Fixed decimal digits (default 2). */
  decimals?: number;
  /** Prepend explicit '+' for positive or '−' for negative values (default false). */
  showSign?: boolean;
  /** Automatically color by polarity (Jade positive / Crimson negative / Titanium neutral). */
  polarityColor?: boolean;
  /** Explicit text color override (takes precedence over polarityColor). */
  color?: string;
  /** Font size in pixels (default 96). */
  fontSize?: number;
  /** Font weight (default 700). */
  fontWeight?: number;
  /** Frame delay before odometer roll begins (default 0). */
  delayFrames?: number;
  /** Optional deterministic duration clamp in frames. */
  durationFrames?: number;
  /** Spring preset from SPRING_CONFIGS (default 'odometer'). */
  springPreset?: SpringPresetKey;
  /** Include thousands separator commas (default true). */
  useGrouping?: boolean;
  /** Optional inline CSS overrides. */
  style?: React.CSSProperties;
}

/**
 * Tabular-Nums JetBrains Mono Rolling Odometer Counter.
 * Driven deterministically by Remotion spring() physics with crisp architectural depth
 * and zero jitter across digits.
 */
export const TelemetryOdometer: React.FC<TelemetryOdometerProps> = ({
  value,
  from = 0,
  prefix = '',
  suffix = '',
  decimals = 2,
  showSign = false,
  polarityColor = false,
  color,
  fontSize = 96,
  fontWeight = 700,
  delayFrames = 0,
  durationFrames,
  springPreset = 'odometer',
  useGrouping = true,
  style,
}) => {
  const fonts = loadStudioFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const localFrame = Math.max(0, frame - delayFrames);
  const progress = spring({
    frame: localFrame,
    fps,
    config: SPRING_CONFIGS[springPreset],
    ...(durationFrames ? { durationInFrames: durationFrames } : {}),
  });

  const currentValue = interpolate(progress, [0, 1], [from, value]);
  const isNegative = currentValue < -1e-9 || (Math.abs(currentValue) < 1e-9 && value < 0);
  const absVal = Math.abs(currentValue);

  const formattedAbs = absVal.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    useGrouping,
  });

  const signStr = isNegative
    ? '−'
    : showSign && value > 0
      ? '+'
      : '';

  const resolvedColor =
    color ??
    (polarityColor
      ? value === 0
        ? COLORS.brushedTitanium
        : SENTIMENT_PALETTE[sentimentFromValue(value)].hex
      : COLORS.brushedTitanium);

  const enterOpacity = interpolate(localFrame, [0, 8], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const enterY = interpolate(progress, [0, 1], [18, 0]);

  return (
    <span
      style={{
        display: 'inline-block',
        fontFamily: fonts.mono,
        fontSize,
        fontWeight,
        lineHeight: 1.02,
        letterSpacing: '-0.03em',
        color: resolvedColor,
        opacity: enterOpacity,
        transform: `translateY(${enterY.toFixed(2)}px)`,
        textShadow:
          '0 10px 28px rgba(3, 9, 20, 0.78), 0 1px 0 rgba(220, 230, 242, 0.14)',
        whiteSpace: 'nowrap',
        ...TYPOGRAPHY.tabularStyle,
        ...style,
      }}
    >
      {signStr}
      {prefix}
      {formattedAbs}
      {suffix}
    </span>
  );
};
