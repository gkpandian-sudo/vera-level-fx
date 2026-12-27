import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import {
  BRAND,
  COLORS,
  SAFE_ZONE,
  SPRING_CONFIGS,
  TYPOGRAPHY,
  loadStudioFonts,
  rgba,
} from '../../theme/tokens';
import { GlassPanel } from './GlassPanel';

export interface BrokerVaultCardProps {
  /** Frame delay before card entrance spring (default 0). */
  delayFrames?: number;
  /** Toggle spring entrance animation (default true). */
  animateIn?: boolean;
  /** Optional headline override (default 'IC Markets'). */
  title?: string;
  /** Optional editorial line override. */
  subtitle?: string;
  /** Optional compact density mode for tighter layouts (default false). */
  compact?: boolean;
  /** Optional container inline styles. */
  style?: React.CSSProperties;
}

const EXECUTION_PILLARS = [
  { label: 'Pricing', value: 'Raw Spread' },
  { label: 'Regulation', value: 'ASIC + CySEC' },
  { label: 'Execution', value: 'No Requotes' },
] as const;

/**
 * High-Craft IC Markets Institutional Vault Card.
 * Preserves brand invariants: icmarkets.com/?camp=91936, IB #91936, Raw Spread,
 * ASIC + CySEC, and honest referral + risk disclosure within Instagram's Safe Stage.
 */
export const BrokerVaultCard: React.FC<BrokerVaultCardProps> = ({
  delayFrames = 0,
  animateIn = true,
  title = BRAND.brokerName,
  subtitle = 'The broker behind every number on this page. Same live account traded every day — no demo.',
  compact = false,
  style,
}) => {
  const fonts = loadStudioFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const localFrame = Math.max(0, frame - delayFrames);
  const ctaSpring = animateIn
    ? spring({
        frame: Math.max(0, localFrame - 8),
        fps,
        config: SPRING_CONFIGS.snappy,
      })
    : 1;

  const ctaScale = interpolate(ctaSpring, [0, 1], [0.94, 1]);
  const ctaOpacity = interpolate(ctaSpring, [0, 1], [0, 1]);

  return (
    <GlassPanel
      sentiment="neutral"
      accentEdge="top"
      variant="deep"
      animateIn={animateIn}
      delayFrames={delayFrames}
      padding={compact ? '26px 28px' : '34px 36px'}
      borderRadius={16}
      width="100%"
      style={{
        maxWidth: SAFE_ZONE.width,
        ...style,
      }}
    >
      {/* Top Row: Context Label + Bullion Gold IB Seal */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: compact ? 14 : 18,
        }}
      >
        <span
          style={{
            fontFamily: fonts.body,
            fontSize: 18,
            fontWeight: 600,
            color: COLORS.mutedSlate,
            letterSpacing: '0.01em',
          }}
        >
          Execution broker
        </span>

        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '6px 13px',
            borderRadius: 8,
            backgroundColor: rgba('bullionGold', 0.14),
            border: `1px solid ${rgba('bullionGold', 0.42)}`,
          }}
        >
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              backgroundColor: COLORS.bullionGold,
            }}
          />
          <span
            style={{
              fontFamily: fonts.mono,
              fontSize: 16,
              fontWeight: 600,
              color: COLORS.bullionGold,
              ...TYPOGRAPHY.tabularStyle,
            }}
          >
            {BRAND.brokerIb}
          </span>
        </div>
      </div>

      {/* Display Brand Lockup */}
      <div
        style={{
          fontFamily: fonts.display,
          fontSize: compact ? 54 : 66,
          fontWeight: 700,
          lineHeight: 1.02,
          letterSpacing: TYPOGRAPHY.tracking.display,
          color: COLORS.brushedTitanium,
          marginBottom: compact ? 16 : 22,
        }}
      >
        {title}
      </div>

      {/* Structured 3-Column Institutional Specs Grid (no generic middle-dot strings) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          borderTop: `1px solid ${rgba('brushedTitanium', 0.14)}`,
          borderBottom: `1px solid ${rgba('brushedTitanium', 0.14)}`,
          padding: compact ? '14px 0' : '18px 0',
          marginBottom: compact ? 18 : 24,
          gap: 12,
        }}
      >
        {EXECUTION_PILLARS.map((pillar, idx) => (
          <div
            key={pillar.label}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
              paddingLeft: idx > 0 ? 14 : 0,
              borderLeft:
                idx > 0 ? `1px solid ${rgba('brushedTitanium', 0.12)}` : 'none',
            }}
          >
            <span
              style={{
                fontFamily: fonts.body,
                fontSize: 15,
                fontWeight: 500,
                color: COLORS.mutedSlate,
              }}
            >
              {pillar.label}
            </span>
            <span
              style={{
                fontFamily: fonts.display,
                fontSize: compact ? 21 : 23,
                fontWeight: 600,
                color:
                  idx === 0 ? COLORS.verifiedJade : COLORS.brushedTitanium,
              }}
            >
              {pillar.value}
            </span>
          </div>
        ))}
      </div>

      {/* Authentic Vera Level Editorial Statement */}
      <p
        style={{
          margin: 0,
          marginBottom: compact ? 20 : 26,
          fontFamily: fonts.body,
          fontSize: compact ? 21 : 24,
          fontWeight: 500,
          lineHeight: 1.42,
          color: rgba('brushedTitanium', 0.88),
        }}
      >
        {subtitle}
      </p>

      {/* Machined Verified Jade & Bullion Rim URL Plate */}
      <div
        style={{
          transform: `scale(${ctaScale.toFixed(4)})`,
          opacity: ctaOpacity,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: compact ? '16px 22px' : '20px 26px',
          borderRadius: 12,
          background: `linear-gradient(135deg, ${rgba('verifiedJade', 0.24)} 0%, ${rgba('sovereignNavy', 0.92)} 100%)`,
          border: `1.5px solid ${rgba('verifiedJade', 0.72)}`,
          boxShadow: `inset 0 1px 0 ${rgba('brushedTitanium', 0.2)}`,
        }}
      >
        <span
          style={{
            fontFamily: fonts.mono,
            fontSize: compact ? 24 : 28,
            fontWeight: 700,
            letterSpacing: '-0.01em',
            color: COLORS.brushedTitanium,
            ...TYPOGRAPHY.tabularStyle,
          }}
        >
          {BRAND.brokerUrl}
        </span>

        <span
          style={{
            fontFamily: fonts.body,
            fontSize: 16,
            fontWeight: 600,
            color: COLORS.verifiedJade,
            padding: '6px 12px',
            borderRadius: 6,
            backgroundColor: rgba('verifiedJade', 0.14),
            border: `1px solid ${rgba('verifiedJade', 0.35)}`,
          }}
        >
          Link in bio
        </span>
      </div>

      {/* Honest Referral & Risk Disclosure */}
      <div
        style={{
          marginTop: compact ? 14 : 18,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontFamily: fonts.body,
          fontSize: 15,
          fontWeight: 500,
          color: COLORS.mutedSlate,
        }}
      >
        <span>Referral link ({BRAND.brokerIb})</span>
        <span>FX margin trading carries high risk</span>
      </div>
    </GlassPanel>
  );
};
