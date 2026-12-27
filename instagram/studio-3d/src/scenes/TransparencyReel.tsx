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
  type Sentiment,
} from '../theme/tokens';
import type { ReelPayload } from '../types/reelProps';
import {
  GlassMonolith3D,
  StudioStage3D,
  type CameraRigPreset,
} from '../components/3d';
import {
  BrandChrome,
  GlassPanel,
  SafeZoneOverlay,
  TelemetryOdometer,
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

/**
 * Transparency Reel — Dignified Crimson Drawdown Disclosure + What Happened / What Changed
 * + Follow CTA. Intentionally omits BrokerVaultCard to preserve authentic non-promotional disclosure.
 */
export const TransparencyReel: React.FC<ReelPayload> = (props) => {
  const fonts = loadStudioFonts();
  const frame = useCurrentFrame();

  const acct = props.account;
  const gain = Number(acct.gain ?? 0);
  const dd = Number(acct.drawdown ?? 0);
  const balance = Number(acct.balance ?? 0);

  const stageSentiment: Sentiment = frame < 235 ? 'negative' : 'positive';

  const resolveCamera = (): CameraRigPreset => {
    if (props.cameraPreset === 'desk') return 'desk';
    if (props.cameraPreset === 'hero') return 'hero';
    if (frame < 120) return 'cinematic';
    if (frame < 235) return 'desk';
    if (frame < 345) return 'orbit';
    return 'vault-low';
  };

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.obsidianVault }}>
      <StudioStage3D
        sentiment={stageSentiment}
        cameraPreset={resolveCamera()}
        showOrbitalRings={true}
        showFloorGrid={true}
        showDustMotes={true}
      >
        {frame < 120 && (
          <group>
            <GlassMonolith3D
              position={[0, 0.2, -0.55]}
              rotation={[0.05, -0.22, 0]}
              width={3.4}
              height={3.6}
              depth={0.24}
              sentiment="negative"
              delayFrames={0}
            />
          </group>
        )}

        {frame >= 120 && frame < 235 && (
          <GlassMonolith3D
            position={[-0.45, 0.15, -0.95]}
            rotation={[0.04, 0.2, -0.02]}
            width={3.7}
            height={3.5}
            depth={0.22}
            sentiment="negative"
            delayFrames={120}
          />
        )}

        {frame >= 235 && frame < 345 && (
          <GlassMonolith3D
            position={[0.45, 0.15, -0.95]}
            rotation={[0.04, -0.2, 0.02]}
            width={3.7}
            height={3.5}
            depth={0.22}
            sentiment="positive"
            delayFrames={235}
          />
        )}

        {frame >= 345 && (
          <group>
            <GlassMonolith3D
              position={[0, 0.25, -1.1]}
              rotation={[0.06, 0.15, 0]}
              width={3.2}
              height={3.4}
              depth={0.22}
              sentiment="positive"
              delayFrames={345}
            />
          </group>
        )}
      </StudioStage3D>

      {/* ACT 1: Dignified Crimson 3D Drawdown Reveal */}
      <Sequence from={0} durationInFrames={120}>
        <ActStage duration={120}>
          <div>
            <div
              style={{
                display: 'inline-block',
                padding: '8px 16px',
                borderRadius: 8,
                backgroundColor: rgba('drawdownCrimson', 0.16),
                border: `1px solid ${rgba('drawdownCrimson', 0.48)}`,
                fontFamily: fonts.mono,
                fontSize: 16,
                fontWeight: 600,
                color: COLORS.drawdownCrimson,
                marginBottom: 16,
              }}
            >
              Full Account Disclosure
            </div>
            <div
              style={{
                fontFamily: fonts.display,
                fontSize: 56,
                fontWeight: 700,
                lineHeight: 1.06,
                letterSpacing: TYPOGRAPHY.tracking.display,
                color: COLORS.brushedTitanium,
              }}
            >
              {props.headlineOverride ?? 'Nothing Hidden.'}
            </div>
          </div>

          <GlassPanel
            sentiment="negative"
            accentEdge="top"
            variant="deep"
            padding="36px 36px"
            delayFrames={6}
          >
            <div style={{ fontFamily: fonts.body, fontSize: 19, color: COLORS.mutedSlate, marginBottom: 8 }}>
              Realized account drawdown ({BRAND.myfxbookLabel})
            </div>
            <TelemetryOdometer
              value={gain}
              suffix="%"
              decimals={1}
              showSign={true}
              color={COLORS.drawdownCrimson}
              fontSize={114}
              delayFrames={6}
              durationFrames={36}
            />
            <div
              style={{
                marginTop: 22,
                paddingTop: 18,
                borderTop: `1px solid ${rgba('brushedTitanium', 0.14)}`,
                display: 'flex',
                justifyContent: 'space-between',
                fontFamily: fonts.mono,
                fontSize: 18,
                color: COLORS.mutedSlate,
                ...TYPOGRAPHY.tabularStyle,
              }}
            >
              <span>Max DD: {dd.toFixed(1)}%</span>
              <span style={{ color: COLORS.brushedTitanium }}>
                Live balance: ${balance.toLocaleString('en-US', { maximumFractionDigits: 0 })}
              </span>
            </div>
          </GlassPanel>
        </ActStage>
      </Sequence>

      {/* ACT 2: What Happened */}
      <Sequence from={120} durationInFrames={115}>
        <ActStage duration={115}>
          <div>
            <div
              style={{
                fontFamily: fonts.mono,
                fontSize: 17,
                fontWeight: 600,
                color: COLORS.drawdownCrimson,
                marginBottom: 8,
              }}
            >
              Post-mortem 01
            </div>
            <div
              style={{
                fontFamily: fonts.display,
                fontSize: 52,
                fontWeight: 700,
                letterSpacing: TYPOGRAPHY.tracking.display,
                color: COLORS.brushedTitanium,
              }}
            >
              What Happened
            </div>
          </div>

          <GlassPanel
            sentiment="negative"
            accentEdge="left"
            variant="deep"
            padding="32px 34px"
            delayFrames={6}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {[
                'Position sizing errors compounded during a volatile XAUUSD run.',
                'Entry frequency was too high across correlated sessions.',
                'Capital eroded faster than individual wins could recover.',
              ].map((line, i) => (
                <div
                  key={i}
                  style={{
                    padding: '16px 20px',
                    borderRadius: 10,
                    backgroundColor: rgba('obsidianVault', 0.56),
                    border: `1px solid ${rgba('drawdownCrimson', 0.25)}`,
                    fontFamily: fonts.body,
                    fontSize: 22,
                    lineHeight: 1.4,
                    color: COLORS.brushedTitanium,
                  }}
                >
                  {line}
                </div>
              ))}
            </div>
          </GlassPanel>
        </ActStage>
      </Sequence>

      {/* ACT 3: What Changed */}
      <Sequence from={235} durationInFrames={110}>
        <ActStage duration={110}>
          <div>
            <div
              style={{
                fontFamily: fonts.mono,
                fontSize: 17,
                fontWeight: 600,
                color: COLORS.verifiedJade,
                marginBottom: 8,
              }}
            >
              Post-mortem 02
            </div>
            <div
              style={{
                fontFamily: fonts.display,
                fontSize: 52,
                fontWeight: 700,
                letterSpacing: TYPOGRAPHY.tracking.display,
                color: COLORS.brushedTitanium,
              }}
            >
              What Changed
            </div>
          </div>

          <GlassPanel
            sentiment="positive"
            accentEdge="left"
            variant="deep"
            padding="32px 34px"
            delayFrames={6}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {[
                'Reduced trade frequency and eliminated over-stacking.',
                'Tightened session filters — London/NY overlap only.',
                'Hard daily equity drawdown limit enforced automatically.',
              ].map((line, i) => (
                <div
                  key={i}
                  style={{
                    padding: '16px 20px',
                    borderRadius: 10,
                    backgroundColor: rgba('obsidianVault', 0.56),
                    border: `1px solid ${rgba('verifiedJade', 0.28)}`,
                    fontFamily: fonts.body,
                    fontSize: 22,
                    lineHeight: 1.4,
                    color: COLORS.brushedTitanium,
                  }}
                >
                  {line}
                </div>
              ))}
            </div>

            <div
              style={{
                marginTop: 22,
                paddingTop: 18,
                borderTop: `1px solid ${rgba('brushedTitanium', 0.14)}`,
                display: 'flex',
                justifyContent: 'space-between',
                fontFamily: fonts.mono,
                fontSize: 18,
                color: COLORS.mutedSlate,
                ...TYPOGRAPHY.tabularStyle,
              }}
            >
              <span>Balance: ${balance.toLocaleString('en-US', { maximumFractionDigits: 0 })}</span>
              <span>Max DD: {dd.toFixed(1)}%</span>
            </div>
          </GlassPanel>
        </ActStage>
      </Sequence>

      {/* ACT 4: Follow CTA (NO BrokerVaultCard on transparency reel) */}
      <Sequence from={345} durationInFrames={75}>
        <ActStage duration={75} fadeOut={false}>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
            <GlassPanel
              sentiment="positive"
              accentEdge="top"
              variant="deep"
              padding="42px 38px"
              width="100%"
              delayFrames={4}
            >
              <div
                style={{
                  fontFamily: fonts.mono,
                  fontSize: 17,
                  color: COLORS.verifiedJade,
                  marginBottom: 14,
                }}
              >
                Live public audit
              </div>
              <div
                style={{
                  fontFamily: fonts.display,
                  fontSize: 56,
                  fontWeight: 700,
                  lineHeight: 1.06,
                  letterSpacing: TYPOGRAPHY.tracking.display,
                  color: COLORS.brushedTitanium,
                  marginBottom: 18,
                }}
              >
                The rebuild is live.
              </div>
              <div
                style={{
                  fontFamily: fonts.body,
                  fontSize: 24,
                  lineHeight: 1.45,
                  color: COLORS.mutedSlate,
                  marginBottom: 28,
                }}
              >
                Every red day and every green day stays online. A trader who shows everything and hides nothing.
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '20px 24px',
                  borderRadius: 12,
                  backgroundColor: rgba('verifiedJade', 0.16),
                  border: `1.5px solid ${rgba('verifiedJade', 0.6)}`,
                }}
              >
                <span
                  style={{
                    fontFamily: fonts.display,
                    fontSize: 30,
                    fontWeight: 700,
                    color: COLORS.brushedTitanium,
                  }}
                >
                  Follow {BRAND.handle}
                </span>
                <span
                  style={{
                    fontFamily: fonts.mono,
                    fontSize: 18,
                    fontWeight: 600,
                    color: COLORS.verifiedJade,
                  }}
                >
                  {BRAND.myfxbookLabel}
                </span>
              </div>
            </GlassPanel>
          </div>
        </ActStage>
      </Sequence>

      <BrandChrome
        sentiment={stageSentiment}
        asOfDate={props.asOfDate}
        showLivePulse={true}
        showVerifyBadge={true}
        showDisclaimer={true}
      />

      <SafeZoneOverlay visible={Boolean(props.showSafeZone)} />
    </AbsoluteFill>
  );
};
