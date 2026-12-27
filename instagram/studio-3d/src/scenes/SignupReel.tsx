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

export const SignupReel: React.FC<ReelPayload> = (props) => {
  const fonts = loadStudioFonts();
  const frame = useCurrentFrame();

  const resolveCamera = (): CameraRigPreset => {
    if (props.cameraPreset === 'desk') return 'desk';
    if (props.cameraPreset === 'hero') return 'hero';
    if (frame < 115) return 'cinematic';
    if (frame < 285) return 'desk';
    return 'vault-low';
  };

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.obsidianVault }}>
      <StudioStage3D
        sentiment={frame < 285 ? 'positive' : 'neutral'}
        cameraPreset={resolveCamera()}
        showOrbitalRings={true}
        showFloorGrid={true}
        showDustMotes={true}
      >
        {frame < 115 && (
          <group>
            <GlassMonolith3D
              position={[0.45, 0.25, -0.55]}
              rotation={[0.05, -0.25, 0.02]}
              width={3.3}
              height={3.6}
              depth={0.24}
              sentiment="positive"
              delayFrames={0}
            />
            <GlassMonolith3D
              position={[-1.2, -0.45, -1.65]}
              rotation={[-0.04, 0.3, -0.02]}
              width={2.0}
              height={2.3}
              depth={0.18}
              sentiment="neutral"
              delayFrames={8}
            />
          </group>
        )}

        {frame >= 115 && frame < 285 && (
          <GlassMonolith3D
            position={[0, 0.15, -0.95]}
            rotation={[0.04, 0.18, 0]}
            width={3.8}
            height={3.7}
            depth={0.24}
            sentiment="positive"
            delayFrames={115}
          />
        )}

        {frame >= 285 && (
          <GlassMonolith3D
            position={[-0.6, 0.3, -1.3]}
            rotation={[0.06, 0.26, -0.02]}
            width={3.1}
            height={3.5}
            depth={0.22}
            sentiment="neutral"
            delayFrames={285}
          />
        )}
      </StudioStage3D>

      {/* ACT 1: Open Your Account Hero */}
      <Sequence from={0} durationInFrames={115}>
        <ActStage duration={115}>
          <div>
            <div
              style={{
                display: 'inline-block',
                padding: '8px 16px',
                borderRadius: 8,
                backgroundColor: rgba('verifiedJade', 0.16),
                border: `1px solid ${rgba('verifiedJade', 0.45)}`,
                fontFamily: fonts.mono,
                fontSize: 16,
                fontWeight: 600,
                color: COLORS.verifiedJade,
                marginBottom: 16,
              }}
            >
              4-Step Setup Walkthrough
            </div>
            <div
              style={{
                fontFamily: fonts.display,
                fontSize: 68,
                fontWeight: 700,
                lineHeight: 1.04,
                letterSpacing: TYPOGRAPHY.tracking.display,
                color: COLORS.brushedTitanium,
              }}
            >
              {props.headlineOverride ?? 'Open Your Account'}
            </div>
          </div>

          <GlassPanel
            sentiment="positive"
            accentEdge="top"
            variant="deep"
            padding="34px 36px"
            delayFrames={6}
          >
            <div
              style={{
                fontFamily: fonts.display,
                fontSize: 36,
                fontWeight: 700,
                color: COLORS.verifiedJade,
                marginBottom: 12,
              }}
            >
              Same broker. Same setup.
            </div>
            <div
              style={{
                fontFamily: fonts.body,
                fontSize: 22,
                lineHeight: 1.45,
                color: COLORS.brushedTitanium,
              }}
            >
              10-minute IC Markets Raw Spread onboarding — ASIC + CySEC regulated.
            </div>
          </GlassPanel>
        </ActStage>
      </Sequence>

      {/* ACT 2: 4-Step Walkthrough Monolith */}
      <Sequence from={115} durationInFrames={170}>
        <ActStage duration={170}>
          <div
            style={{
              fontFamily: fonts.display,
              fontSize: 42,
              fontWeight: 700,
              letterSpacing: TYPOGRAPHY.tracking.tight,
              color: COLORS.brushedTitanium,
            }}
          >
            How To Get Started
          </div>

          <GlassPanel
            sentiment="positive"
            accentEdge="top"
            variant="deep"
            padding="26px 28px"
            delayFrames={4}
            style={{ flex: 1, marginTop: 14, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[
                {
                  title: 'Use the link in bio',
                  detail: 'Open via icmarkets.com/?camp=91936 (not direct)',
                },
                {
                  title: 'Select Raw Spread account',
                  detail: 'ECN pricing from 0.0 pips for tight XAUUSD & FX execution',
                },
                {
                  title: 'Verify ID in ~10 minutes',
                  detail: 'Regulated under ASIC + CySEC compliance standards',
                },
                {
                  title: 'DM me "DONE"',
                  detail: 'I will walk you through the platform setup personally',
                },
              ].map((step, i) => (
                <div
                  key={step.title}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '44px 1fr',
                    gap: 14,
                    padding: '14px 16px',
                    borderRadius: 10,
                    backgroundColor: rgba('obsidianVault', 0.56),
                    border: `1px solid ${rgba('brushedTitanium', 0.12)}`,
                  }}
                >
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 8,
                      backgroundColor: rgba('verifiedJade', 0.16),
                      border: `1px solid ${rgba('verifiedJade', 0.45)}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontFamily: fonts.mono,
                      fontSize: 18,
                      fontWeight: 700,
                      color: COLORS.verifiedJade,
                    }}
                  >
                    0{i + 1}
                  </div>
                  <div>
                    <div
                      style={{
                        fontFamily: fonts.display,
                        fontSize: 22,
                        fontWeight: 700,
                        color: COLORS.brushedTitanium,
                      }}
                    >
                      {step.title}
                    </div>
                    <div
                      style={{
                        fontFamily: fonts.body,
                        fontSize: 16.5,
                        color: COLORS.mutedSlate,
                        marginTop: 2,
                      }}
                    >
                      {step.detail}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div
              style={{
                marginTop: 14,
                paddingTop: 14,
                borderTop: `1px solid ${rgba('brushedTitanium', 0.14)}`,
                fontFamily: fonts.body,
                fontSize: 16,
                color: COLORS.bullionGold,
              }}
            >
              Referral link ({BRAND.brokerIb}) — I earn IB commission at zero extra cost to you.
            </div>
          </GlassPanel>
        </ActStage>
      </Sequence>

      {/* ACT 3: BrokerVaultCard */}
      <Sequence from={285} durationInFrames={105}>
        <ActStage duration={105} fadeOut={false}>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
            <BrokerVaultCard
              delayFrames={4}
              subtitle="Link is in bio. DM me DONE after you open your Raw Spread account."
            />
          </div>
        </ActStage>
      </Sequence>

      <BrandChrome
        sentiment="positive"
        asOfDate={props.asOfDate}
        showLivePulse={true}
        showVerifyBadge={true}
        showDisclaimer={true}
      />

      <SafeZoneOverlay visible={Boolean(props.showSafeZone)} />
    </AbsoluteFill>
  );
};
