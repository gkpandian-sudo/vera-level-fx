import React from 'react';
import { AbsoluteFill } from 'remotion';
import {
  BRAND,
  COLORS,
  SAFE_ZONE,
  TYPOGRAPHY,
  rgba,
} from '../../theme/tokens';

export interface SafeZoneOverlayProps {
  /** Toggle visibility of the safe-zone & Instagram chrome QA overlay (default true). */
  visible?: boolean;
  /** Render semi-transparent mock Instagram Reels header, right rail, and bottom caption bar (default true). */
  showMockChrome?: boolean;
  /** Render dashed safe-stage boundary and pixel clearance tags (default true). */
  showGuides?: boolean;
  /** Optional handle override shown in the mock bottom Instagram caption preview. */
  handle?: string;
}

/**
 * Instagram Reels 9:16 Safe-Zone & Mock Native Chrome Overlay.
 * Visualizes exact occluded regions (top 220px, bottom 380px, right 160px, left 64px)
 * so the Director Console and QA can verify zero clipped or hidden telemetry.
 */
export const SafeZoneOverlay: React.FC<SafeZoneOverlayProps> = ({
  visible = true,
  showMockChrome = true,
  showGuides = true,
  handle = BRAND.handle,
}) => {
  if (!visible) return null;

  const hazardFill = 'rgba(244, 63, 94, 0.14)';
  const hazardBorder = 'rgba(244, 63, 94, 0.55)';
  const guideStroke = rgba('bullionGold', 0.78);

  const badgeStyle: React.CSSProperties = {
    fontFamily: TYPOGRAPHY.mono,
    fontSize: 16,
    fontWeight: 600,
    color: COLORS.bullionGold,
    backgroundColor: 'rgba(3, 9, 20, 0.86)',
    border: `1px solid ${rgba('bullionGold', 0.5)}`,
    borderRadius: 6,
    padding: '4px 10px',
    letterSpacing: '0.04em',
    ...TYPOGRAPHY.tabularStyle,
  };

  return (
    <AbsoluteFill
      style={{
        pointerEvents: 'none',
        zIndex: 90,
      }}
    >
      {/* Top Occlusion Zone (0 .. 220px) */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: SAFE_ZONE.top,
          backgroundColor: hazardFill,
          borderBottom: `1px dashed ${hazardBorder}`,
        }}
      />

      {/* Bottom Occlusion Zone (bottom 380px) */}
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: SAFE_ZONE.bottom,
          backgroundColor: hazardFill,
          borderTop: `1px dashed ${hazardBorder}`,
        }}
      />

      {/* Right Action Rail Occlusion Zone (right 160px between top & bottom) */}
      <div
        style={{
          position: 'absolute',
          top: SAFE_ZONE.top,
          bottom: SAFE_ZONE.bottom,
          right: 0,
          width: SAFE_ZONE.right,
          backgroundColor: hazardFill,
          borderLeft: `1px dashed ${hazardBorder}`,
        }}
      />

      {/* Left Margin Guide (left 64px between top & bottom) */}
      <div
        style={{
          position: 'absolute',
          top: SAFE_ZONE.top,
          bottom: SAFE_ZONE.bottom,
          left: 0,
          width: SAFE_ZONE.left,
          backgroundColor: 'rgba(229, 181, 103, 0.08)',
          borderRight: `1px dashed ${rgba('bullionGold', 0.45)}`,
        }}
      />

      {/* Golden Action Safe Stage Frame (856 x 1320) */}
      {showGuides && (
        <div
          style={{
            position: 'absolute',
            top: SAFE_ZONE.top,
            left: SAFE_ZONE.left,
            width: SAFE_ZONE.width,
            height: SAFE_ZONE.height,
            border: `2px dashed ${guideStroke}`,
            boxSizing: 'border-box',
          }}
        >
          <div style={{ position: 'absolute', top: -38, left: 0, ...badgeStyle }}>
            Top clearance {SAFE_ZONE.top}px
          </div>
          <div style={{ position: 'absolute', top: -38, right: 0, ...badgeStyle }}>
            Safe stage {SAFE_ZONE.width}×{SAFE_ZONE.height}
          </div>
          <div style={{ position: 'absolute', bottom: -38, left: 0, ...badgeStyle }}>
            Bottom clearance {SAFE_ZONE.bottom}px
          </div>
          <div
            style={{
              position: 'absolute',
              top: 16,
              right: -148,
              ...badgeStyle,
            }}
          >
            Right {SAFE_ZONE.right}px
          </div>
        </div>
      )}

      {/* Realistic Mock Instagram Reels Native Chrome */}
      {showMockChrome && (
        <>
          {/* Mock Top Bar (inside top 220px) */}
          <div
            style={{
              position: 'absolute',
              top: 96,
              left: 44,
              right: 44,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              opacity: 0.72,
              color: '#FFFFFF',
              fontFamily: TYPOGRAPHY.body,
            }}
          >
            <span style={{ fontSize: 36, fontWeight: 700, letterSpacing: '-0.02em' }}>
              Reels
            </span>
            {/* Camera icon */}
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
              <circle cx="12" cy="13" r="4" />
            </svg>
          </div>

          {/* Mock Right Action Rail (inside right 160px, lower half) */}
          <div
            style={{
              position: 'absolute',
              right: 34,
              bottom: 240,
              width: 92,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 34,
              opacity: 0.72,
              color: '#FFFFFF',
              fontFamily: TYPOGRAPHY.body,
            }}
          >
            {[
              { label: '1.2K', path: 'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z' },
              { label: '84', path: 'M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z' },
              { label: '312', path: 'M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z' },
            ].map((item) => (
              <div
                key={item.label}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                  <path d={item.path} />
                </svg>
                <span style={{ fontSize: 18, fontWeight: 600 }}>{item.label}</span>
              </div>
            ))}
            {/* Audio cover square */}
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 10,
                border: '2px solid rgba(255,255,255,0.85)',
                backgroundColor: 'rgba(7, 26, 51, 0.85)',
              }}
            />
          </div>

          {/* Mock Bottom Handle / Caption / Audio Bar (inside bottom 380px) */}
          <div
            style={{
              position: 'absolute',
              left: 44,
              right: 176,
              bottom: 74,
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
              opacity: 0.72,
              color: '#FFFFFF',
              fontFamily: TYPOGRAPHY.body,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: '50%',
                  border: `2px solid ${COLORS.bullionGold}`,
                  backgroundColor: COLORS.sovereignNavy,
                }}
              />
              <span style={{ fontSize: 26, fontWeight: 700 }}>{handle}</span>
              <span
                style={{
                  fontSize: 20,
                  fontWeight: 600,
                  padding: '6px 18px',
                  borderRadius: 8,
                  border: '1.5px solid rgba(255,255,255,0.75)',
                }}
              >
                Follow
              </span>
            </div>
            <div style={{ fontSize: 23, lineHeight: 1.35, color: 'rgba(255,255,255,0.88)' }}>
              Verified live FX telemetry — Myfxbook #12044019 · full audit trail in bio...
            </div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                fontSize: 20,
                color: 'rgba(255,255,255,0.82)',
              }}
            >
              <span>♫</span>
              <span>Original audio — {handle}</span>
            </div>
          </div>
        </>
      )}
    </AbsoluteFill>
  );
};
