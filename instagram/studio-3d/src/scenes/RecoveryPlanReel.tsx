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
 * Recovery Plan Reel — Actuals-only rebuild telemetry (strictly zero projections).
 */
export const RecoveryPlanReel: React.FC<ReelPayload> = (props) => {
  const fonts = loadStudioFonts();
  const frame = useCurrentFrame();

  const acct = props.account;
  const recoveryDay = Math.max(0, Math.round(props.recoveryDay ?? 0));
  const balance = Number(acct.balance ?? 0);
  const pf = Number(acct.profitFactor ?? 0);

  const pfNote =
    pf > 0 && pf < 1.0
      ? 'Rebuilding'
      : pf >= 1.2
        ? 'Above 1.2 benchmark'
        : pf >= 1.0
          ? 'Net positive'
          : 'Live audit';

  const resolveCamera = (): CameraRigPreset => {
    if (props.cameraPreset === 'desk') return 'desk';
    if (props.cameraPreset === 'hero') return 'hero';
    if (frame < 120) return 'cinematic';
    if (frame < 325) return 'desk';
    return 'vault-low';
  };

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.obsidianVault }}>
      <StudioStage3D
        sentiment={frame < 325 ? 'positive' : 'neutral'}
        cameraPreset={resolveCamera()}
        showOrbitalRings={true}
        showFloorGrid={true}
        showDustMotes={true}
      >
        {frame < 120 && (
          <group>
            <GlassMonolith3D
              position={[-0.45, 0.25, -0.55]}
              rotation={[0.05, 0.25, -0.02]}
              width={3.3}
              height={3.6}
              depth={0.24}
              sentiment="positive"
              delayFrames={0}
            />
            <GlassMonolith3D
              position={[1.15, -0.45, -1.6]}
              rotation={[-0.04, -0.3, 0.02]}
              width={2.0}
              height={2.3}
              depth={0.18}
              sentiment="neutral"
              delayFrames={8}
            />
          </group>
        )}

        {frame >= 120 && frame < 325 && (
          <GlassMonolith3D
            position={[0, 0.15, -0.9]}
            rotation={[0.04, -0.18, 0]}
            width={3.8}
            height={3.6}
            depth={0.22}
            sentiment="positive"
            delayFrames={120}
          />
        )}

        {frame >= 325 && (
          <GlassMonolith3D
            position={[0.6, 0.3, -1.3]}
            rotation={[0.06, -0.26, 0.02]}
            width={3.1}
            height={3.5}
            depth={0.22}
            sentiment="neutral"
            delayFrames={325}
          />
        )}
      </StudioStage3D>

      {/* ACT 1: Rebuild Day N Spring Hero */}
      <Sequence from={0} durationInFrames={120}>
        <ActStage duration={120}>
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
              Public Account Rebuild
            </div>
            <div
              style={{
                fontFamily: fonts.display,
                fontSize: 54,
                fontWeight: 700,
                lineHeight: 1.06,
                letterSpacing: TYPOGRAPHY.tracking.display,
                color: COLORS.brushedTitanium,
              }}
            >
              {props.headlineOverride ?? 'Actuals Only. No Projections.'}
            </div>
          </div>

          <GlassPanel
            sentiment="positive"
            accentEdge="top"
            variant="deep"
            padding="36px 36px"
            delayFrames={6}
          >
            <div style={{ fontFamily: fonts.body, fontSize: 19, color: COLORS.mutedSlate, marginBottom: 8 }}>
              Live rebuild progress
            </div>
            {recoveryDay > 0 ? (
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 18 }}>
                <span
                  style={{
                    fontFamily: fonts.display,
                    fontSize: 72,
                    fontWeight: 700,
                    color: COLORS.brushedTitanium,
                  }}
                >
                  Day
                </span>
                <TelemetryOdometer
                  value={recoveryDay}
                  decimals={0}
                  color={COLORS.verifiedJade}
                  fontSize={114}
                  delayFrames={6}
                  durationFrames={34}
                  springPreset="snappy"
                />
              </div>
            ) : (
              <div
                style={{
                  fontFamily: fonts.display,
                  fontSize: 82,
                  fontWeight: 700,
                  color: COLORS.verifiedJade,
                }}
              >
                Rebuild Live
              </div>
            )}
            <div
              style={{
                marginTop: 22,
                paddingTop: 18,
                borderTop: `1px solid ${rgba('brushedTitanium', 0.14)}`,
                fontFamily: fonts.body,
                fontSize: 19,
                color: COLORS.mutedSlate,
              }}
            >
              Every trade audited in real time on {BRAND.myfxbookLabel}.
            </div>
          </GlassPanel>
        </ActStage>
      </Sequence>

      {/* ACT 2: Rebuild Rules & Live Actuals Telemetry */}
      <Sequence from={120} durationInFrames={205}>
        <ActStage duration={205}>
          <div>
            <div
              style={{
                fontFamily: fonts.display,
                fontSize: 42,
                fontWeight: 700,
                letterSpacing: TYPOGRAPHY.tracking.tight,
                color: COLORS.brushedTitanium,
              }}
            >
              What The Rebuild Looks Like
            </div>
            <div style={{ fontFamily: fonts.body, fontSize: 19, color: COLORS.mutedSlate, marginTop: 4 }}>
              Strict execution rules — verified live numbers only
            </div>
          </div>

          <GlassPanel
            sentiment="positive"
            accentEdge="top"
            variant="deep"
            padding="28px 30px"
            delayFrames={5}
            style={{ flex: 1, marginTop: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[
                'London / NY overlap sessions only.',
                'ATR-based sizing — max 1% risk per trade.',
                'Hard daily equity drawdown limit enforced.',
              ].map((rule, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 14,
                    padding: '15px 18px',
                    borderRadius: 10,
                    backgroundColor: rgba('obsidianVault', 0.56),
                    border: `1px solid ${rgba('verifiedJade', 0.25)}`,
                  }}
                >
                  <span
                    style={{
                      fontFamily: fonts.mono,
                      fontSize: 16,
                      fontWeight: 700,
                      color: COLORS.verifiedJade,
                    }}
                  >
                    0{i + 1}
                  </span>
                  <span
                    style={{
                      fontFamily: fonts.body,
                      fontSize: 21,
                      fontWeight: 500,
                      color: COLORS.brushedTitanium,
                    }}
                  >
                    {rule}
                  </span>
                </div>
              ))}
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 14,
                marginTop: 18,
                paddingTop: 18,
                borderTop: `1px solid ${rgba('brushedTitanium', 0.14)}`,
              }}
            >
              <div
                style={{
                  padding: '16px 18px',
                  borderRadius: 10,
                  backgroundColor: rgba('obsidianVault', 0.62),
                  border: `1px solid ${rgba('brushedTitanium', 0.12)}`,
                }}
              >
                <div style={{ fontFamily: fonts.body, fontSize: 15, color: COLORS.mutedSlate }}>
                  Live balance
                </div>
                <div
                  style={{
                    fontFamily: fonts.mono,
                    fontSize: 32,
                    fontWeight: 700,
                    color: COLORS.brushedTitanium,
                    marginTop: 4,
                    ...TYPOGRAPHY.tabularStyle,
                  }}
                >
                  ${balance.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                </div>
              </div>
              <div
                style={{
                  padding: '16px 18px',
                  borderRadius: 10,
                  backgroundColor: rgba('obsidianVault', 0.62),
                  border: `1px solid ${rgba('brushedTitanium', 0.12)}`,
                }}
              >
                <div style={{ fontFamily: fonts.body, fontSize: 15, color: COLORS.mutedSlate }}>
                  Profit factor ({pfNote})
                </div>
                <div
                  style={{
                    fontFamily: fonts.mono,
                    fontSize: 32,
                    fontWeight: 700,
                    color: pf >= 1 ? COLORS.verifiedJade : COLORS.bullionGold,
                    marginTop: 4,
                    ...TYPOGRAPHY.tabularStyle,
                  }}
                >
                  {pf.toFixed(2)}
                </div>
              </div>
            </div>
          </GlassPanel>
        </ActStage>
      </Sequence>

      {/* ACT 3: BrokerVaultCard */}
      <Sequence from={325} durationInFrames={95}>
        <ActStage duration={95} fadeOut={false}>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
            <BrokerVaultCard delayFrames={4} />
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
