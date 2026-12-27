import React from 'react';
import {
  AbsoluteFill,
  Sequence,
  interpolate,
  useCurrentFrame,
} from 'remotion';
import {
  BRAND,
  COLORS,
  SAFE_ZONE,
  TYPOGRAPHY,
  loadStudioFonts,
  rgba,
} from '../theme/tokens';
import type { ReelPayload } from '../types/reelProps';
import {
  GlassMonolith3D,
  StudioStage3D,
  type CameraRigPreset,
} from '../components/3d';
import {
  BrandChrome,
  BrokerVaultCard,
  GlassPanel,
  SafeZoneOverlay,
} from '../components/hud';

const ActStage: React.FC<{
  duration: number;
  fadeOut?: boolean;
  children: React.ReactNode;
}> = ({ duration, fadeOut = true, children }) => {
  const frame = useCurrentFrame();
  const inAlpha = interpolate(frame, [0, 12], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const outAlpha = fadeOut
    ? interpolate(frame, [duration - 10, duration], [1, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 1;

  return (
    <AbsoluteFill
      style={{
        opacity: Math.min(inAlpha, outAlpha),
        left: SAFE_ZONE.left,
        right: SAFE_ZONE.right,
        top: 300,
        bottom: 422,
        width: 'auto',
        height: 'auto',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

export const BrokerReel: React.FC<ReelPayload> = (props) => {
  const fonts = loadStudioFonts();
  const frame = useCurrentFrame();

  const resolveCamera = (): CameraRigPreset => {
    if (props.cameraPreset === 'desk') return 'desk';
    if (props.cameraPreset === 'hero') return 'hero';
    if (frame < 130) return 'cinematic';
    if (frame < 270) return 'orbit';
    return 'vault-low';
  };

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.obsidianVault }}>
      <StudioStage3D
        sentiment="neutral"
        cameraPreset={resolveCamera()}
        showOrbitalRings={true}
        showFloorGrid={true}
        showDustMotes={true}
      >
        {frame < 130 && (
          <group>
            <GlassMonolith3D
              position={[-0.45, 0.25, -0.55]}
              rotation={[0.06, 0.26, -0.02]}
              width={3.3}
              height={3.6}
              depth={0.24}
              sentiment="neutral"
              delayFrames={0}
            />
            <GlassMonolith3D
              position={[1.2, -0.45, -1.65]}
              rotation={[-0.04, -0.32, 0.02]}
              width={2.1}
              height={2.4}
              depth={0.18}
              sentiment="positive"
              delayFrames={8}
            />
          </group>
        )}

        {frame >= 130 && frame < 270 && (
          <GlassMonolith3D
            position={[0, 0.15, -0.95]}
            rotation={[0.04, -0.2, 0]}
            width={3.8}
            height={3.6}
            depth={0.24}
            sentiment="positive"
            delayFrames={130}
          />
        )}

        {frame >= 270 && (
          <GlassMonolith3D
            position={[0.6, 0.3, -1.3]}
            rotation={[0.06, -0.26, 0.02]}
            width={3.1}
            height={3.5}
            depth={0.22}
            sentiment="neutral"
            delayFrames={270}
          />
        )}
      </StudioStage3D>

      {/* ACT 1: IC Markets Institutional 3D Hero */}
      <Sequence from={0} durationInFrames={130}>
        <ActStage duration={130}>
          <div>
            <div
              style={{
                display: 'inline-block',
                padding: '8px 16px',
                borderRadius: 8,
                backgroundColor: rgba('bullionGold', 0.15),
                border: `1px solid ${rgba('bullionGold', 0.44)}`,
                fontFamily: fonts.mono,
                fontSize: 16,
                fontWeight: 600,
                color: COLORS.bullionGold,
                marginBottom: 18,
              }}
            >
              Institutional Execution Partner · {BRAND.brokerIb}
            </div>
            <div
              style={{
                fontFamily: fonts.display,
                fontSize: 78,
                fontWeight: 700,
                lineHeight: 1.02,
                letterSpacing: TYPOGRAPHY.tracking.display,
                color: COLORS.brushedTitanium,
              }}
            >
              {props.headlineOverride ?? BRAND.brokerName}
            </div>
          </div>

          <GlassPanel
            sentiment="neutral"
            accentEdge="top"
            variant="deep"
            padding="34px 36px"
            delayFrames={8}
          >
            <div
              style={{
                fontFamily: fonts.display,
                fontSize: 32,
                fontWeight: 600,
                color: COLORS.verifiedJade,
                marginBottom: 12,
              }}
            >
              Every Vera Level trade runs here.
            </div>
            <div
              style={{
                fontFamily: fonts.body,
                fontSize: 22,
                lineHeight: 1.45,
                color: COLORS.brushedTitanium,
              }}
            >
              Live ECN/STP execution with spreads from 0.0 pips — audited daily on {BRAND.myfxbookLabel}.
            </div>
          </GlassPanel>
        </ActStage>
      </Sequence>

      {/* ACT 2: Execution Specifications Monolith */}
      <Sequence from={130} durationInFrames={140}>
        <ActStage duration={140}>
          <div
            style={{
              fontFamily: fonts.display,
              fontSize: 44,
              fontWeight: 700,
              letterSpacing: TYPOGRAPHY.tracking.tight,
              color: COLORS.brushedTitanium,
            }}
          >
            Why Raw Spread Matters
          </div>

          <GlassPanel
            sentiment="positive"
            accentEdge="top"
            variant="deep"
            padding="30px 32px"
            delayFrames={5}
            style={{ flex: 1, marginTop: 18, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {[
                { label: 'Pricing model', value: 'Raw Spread from 0.0 pips' },
                { label: 'Order routing', value: 'ECN / STP — No requotes' },
                { label: 'Regulation', value: 'ASIC + CySEC regulated' },
                { label: 'Account verified', value: 'Same live account — no demo' },
              ].map((spec) => (
                <div
                  key={spec.label}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '18px 20px',
                    borderRadius: 10,
                    backgroundColor: rgba('obsidianVault', 0.56),
                    border: `1px solid ${rgba('brushedTitanium', 0.12)}`,
                  }}
                >
                  <span style={{ fontFamily: fonts.body, fontSize: 18, color: COLORS.mutedSlate }}>
                    {spec.label}
                  </span>
                  <span
                    style={{
                      fontFamily: fonts.display,
                      fontSize: 22,
                      fontWeight: 600,
                      color: COLORS.brushedTitanium,
                    }}
                  >
                    {spec.value}
                  </span>
                </div>
              ))}
            </div>

            <div
              style={{
                paddingTop: 16,
                borderTop: `1px solid ${rgba('brushedTitanium', 0.14)}`,
                fontFamily: fonts.mono,
                fontSize: 17,
                color: COLORS.bullionGold,
              }}
            >
              {BRAND.brokerUrl} · {BRAND.brokerIb}
            </div>
          </GlassPanel>
        </ActStage>
      </Sequence>

      {/* ACT 3: BrokerVaultCard */}
      <Sequence from={270} durationInFrames={120}>
        <ActStage duration={120} fadeOut={false}>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
            <BrokerVaultCard delayFrames={4} />
          </div>
        </ActStage>
      </Sequence>

      <BrandChrome
        sentiment="neutral"
        asOfDate={props.asOfDate}
        showLivePulse={true}
        showVerifyBadge={true}
        showDisclaimer={true}
      />

      <SafeZoneOverlay visible={Boolean(props.showSafeZone)} />
    </AbsoluteFill>
  );
};
