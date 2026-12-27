import React from 'react';
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import {
  BRAND,
  COLORS,
  SAFE_ZONE,
  SENTIMENT_PALETTE,
  TYPOGRAPHY,
  loadStudioFonts,
  rgba,
  type Sentiment,
} from '../../theme/tokens';

export interface BrandChromeProps {
  /** Polarity tint for optional live pulse beacon (default 'positive'). */
  sentiment?: Sentiment;
  /** Optional subtitle next to @veralevel.fx (default 'Singapore'). */
  tag?: string;
  /** Show subtle pulsing live status indicator next to handle (default true). */
  showLivePulse?: boolean;
  /** Show institutional Myfxbook #12044019 verification badge on right side (default true). */
  showVerifyBadge?: boolean;
  /** Show honest FX margin risk disclaimer cleanly inside the bottom safe zone (default true). */
  showDisclaimer?: boolean;
  /** Override bottom offset in pixels for the disclaimer line (default 382 — stays inside safe zone & below LiveTicker3D). */
  disclaimerBottom?: number;
  /** Custom risk disclaimer copy override. */
  disclaimerText?: string;
  /** Optional as-of date string shown subtly when provided (e.g. '27 Dec 2026'). */
  asOfDate?: string;
}

/**
 * Institutional Brand Header & Honest Risk Disclaimer Chrome.
 * Strictly engineered inside Instagram's 9:16 Safe Stage (top = 225px, left = 64px,
 * right = 160px, disclaimer bottom = 382px) so zero identity marks are ever occluded.
 */
export const BrandChrome: React.FC<BrandChromeProps> = ({
  sentiment = 'positive',
  tag = BRAND.location,
  showLivePulse = true,
  showVerifyBadge = true,
  showDisclaimer = true,
  disclaimerBottom = 382,
  disclaimerText = BRAND.riskDisclaimer,
  asOfDate,
}) => {
  const fonts = loadStudioFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const fadeIn = interpolate(frame, [0, 12], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const t = frame / Math.max(1, fps);
  const pulseScale = 1 + 0.35 * (0.5 + 0.5 * Math.sin(t * 4.2));
  const pulseOpacity = 0.65 - 0.45 * (0.5 + 0.5 * Math.sin(t * 4.2));
  const beaconColor = SENTIMENT_PALETTE[sentiment].hex;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 40,
        opacity: fadeIn,
      }}
    >
      {/* Top Safe-Zone Institutional Identity Lockup (y = 225px, x ∈ [64, 920]) */}
      <div
        style={{
          position: 'absolute',
          top: SAFE_ZONE.brandTop,
          left: SAFE_ZONE.left,
          right: SAFE_ZONE.right,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
        }}
      >
        {/* Left: Handle + Precision Divider + Context Tag */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '10px 16px',
            borderRadius: 10,
            backgroundColor: rgba('obsidianVault', 0.66),
            border: `1px solid ${rgba('brushedTitanium', 0.14)}`,
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
          }}
        >
          {showLivePulse && (
            <span
              style={{
                position: 'relative',
                width: 10,
                height: 10,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <span
                style={{
                  position: 'absolute',
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  backgroundColor: beaconColor,
                  transform: `scale(${pulseScale.toFixed(3)})`,
                  opacity: pulseOpacity,
                }}
              />
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  backgroundColor: beaconColor,
                }}
              />
            </span>
          )}

          <span
            style={{
              fontFamily: fonts.display,
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: '-0.02em',
              color: COLORS.brushedTitanium,
            }}
          >
            {BRAND.handle}
          </span>

          {(tag || asOfDate) && (
            <>
              <span
                style={{
                  width: 1,
                  height: 16,
                  backgroundColor: rgba('brushedTitanium', 0.22),
                }}
              />
              <span
                style={{
                  fontFamily: fonts.body,
                  fontSize: 17,
                  fontWeight: 500,
                  color: COLORS.mutedSlate,
                }}
              >
                {asOfDate ?? tag}
              </span>
            </>
          )}
        </div>

        {/* Right: Verified Myfxbook #12044019 Seal (safely inside x <= 920px) */}
        {showVerifyBadge && (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 9,
              padding: '10px 15px',
              borderRadius: 10,
              backgroundColor: rgba('sovereignNavy', 0.72),
              border: `1px solid ${rgba('verifiedJade', 0.34)}`,
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
            }}
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke={COLORS.verifiedJade}
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <polyline points="9 12 11 14 15 10" />
            </svg>
            <span
              style={{
                fontFamily: fonts.mono,
                fontSize: 16,
                fontWeight: 600,
                color: COLORS.brushedTitanium,
                ...TYPOGRAPHY.tabularStyle,
              }}
            >
              {BRAND.myfxbookLabel}
            </span>
          </div>
        )}
      </div>

      {/* Bottom Safe-Boundary Honest Risk Disclaimer */}
      {showDisclaimer && (
        <div
          style={{
            position: 'absolute',
            bottom: Math.max(SAFE_ZONE.bottom + 2, disclaimerBottom),
            left: SAFE_ZONE.left,
            right: SAFE_ZONE.right,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <span
            style={{
              fontFamily: fonts.body,
              fontSize: 13.5,
              fontWeight: 500,
              lineHeight: 1.25,
              color: rgba('mutedSlate', 0.78),
              textAlign: 'center',
              textShadow: '0 2px 8px rgba(3, 9, 20, 0.9)',
            }}
          >
            {disclaimerText}
          </span>
        </div>
      )}
    </div>
  );
};
