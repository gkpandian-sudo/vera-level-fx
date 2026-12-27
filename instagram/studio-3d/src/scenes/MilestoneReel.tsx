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
  sentimentFromValue,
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

export const MilestoneReel: React.FC<ReelPayload> = (props) => {
  const fonts = loadStudioFonts();
  const frame = useCurrentFrame();

  const acct = props.account;
  const gain = Number(acct.gain ?? 0);
  const pf = Number(acct.profitFactor ?? 0);
  const trades = Math.round(Number(acct.trades ?? 0));
  const pips = Math.round(Number(acct.pips ?? 0));
  const milestoneLabel =
    props.headlineOverride ?? props.milestoneLabel ?? '1,000 Verified Live Trades';

  const gainSign = gain >= 0 ? '+' : '−';

  const resolveCamera = (): CameraRigPreset => {
    if (props.cameraPreset === 'desk') return 'desk';
    if (props.cameraPreset === 'hero') return 'hero';
    if (frame < 130) return 'cinematic';
    if (frame < 285) return 'orbit';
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
              rotation={[0.05, 0.26, -0.02]}
              width={3.4}
              height={3.6}
              depth={0.24}
              sentiment="neutral"
              delayFrames={0}
            />
            <GlassMonolith3D
              position={[1.2, -0.45, -1.65]}
              rotation={[-0.04, -0.32, 0.02]}
              width={2.0}
              height={2.3}
              depth={0.18}
              sentiment="positive"
              delayFrames={8}
            />
          </group>
        )}

        {frame >= 130 && frame < 285 && (
          <GlassMonolith3D
            position={[0, 0.15, -0.95]}
            rotation={[0.04, -0.2, 0]}
            width={3.8}
            height={3.6}
            depth={0.24}
            sentiment={sentimentFromValue(gain)}
            delayFrames={130}
          />
        )}

        {frame >= 285 && (
          <GlassMonolith3D
            position={[0.65, 0.3, -1.3]}
            rotation={[0.06, -0.26, 0.02]}
            width={3.1}
            height={3.5}
            depth={0.22}
            sentiment="neutral"
            delayFrames={285}
          />
        )}
      </StudioStage3D>

      {/* ACT 1: Milestone Vault Reveal */}
      <Sequence from={0} durationInFrames={130}>
        <ActStage duration={130}>
          <div>
            <div
              style={{
                display: 'inline-block',
                padding: '8px 16px',
                borderRadius: 8,
                backgroundColor: rgba('bullionGold', 0.16),
                border: `1px solid ${rgba('bullionGold', 0.48)}`,
                fontFamily: fonts.mono,
                fontSize: 16,
                fontWeight: 600,
                color: COLORS.bullionGold,
                marginBottom: 18,
              }}
            >
              Verified Live Milestone
            </div>
            <div
              style={{
                fontFamily: fonts.display,
                fontSize: 64,
                fontWeight: 700,
                lineHeight: 1.06,
                letterSpacing: TYPOGRAPHY.tracking.display,
                color: COLORS.brushedTitanium,
              }}
            >
              {milestoneLabel}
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
                fontWeight: 700,
                color: COLORS.bullionGold,
                marginBottom: 10,
              }}
            >
              Not projections. Milestones are real.
            </div>
            <div
              style={{
                fontFamily: fonts.body,
                fontSize: 22,
                lineHeight: 1.45,
                color: COLORS.brushedTitanium,
              }}
            >
              Audited live on {BRAND.myfxbookLabel}. Follow to watch the next milestone unfold live.
            </div>
          </GlassPanel>
        </ActStage>
      </Sequence>

      {/* ACT 2: Verified Actuals Monolith */}
      <Sequence from={130} durationInFrames={155}>
        <ActStage duration={155}>
          <div
            style={{
              fontFamily: fonts.display,
              fontSize: 42,
              fontWeight: 700,
              letterSpacing: TYPOGRAPHY.tracking.tight,
              color: COLORS.brushedTitanium,
            }}
          >
            Verified Account Actuals
          </div>

          <GlassPanel
            sentiment={sentimentFromValue(gain)}
            accentEdge="top"
            variant="deep"
            padding="30px 32px"
            delayFrames={4}
          >
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 16,
                marginBottom: 22,
              }}
            >
              {[
                {
                  label: 'Total return',
                  val: `${gainSign}${Math.abs(gain).toFixed(1)}%`,
                  color: gain >= 0 ? COLORS.verifiedJade : COLORS.drawdownCrimson,
                },
                {
                  label: 'Profit factor',
                  val: pf.toFixed(2),
                  color: pf >= 1 ? COLORS.verifiedJade : COLORS.bullionGold,
                },
                {
                  label: 'Audited trades',
                  val: trades.toLocaleString('en-US'),
                  color: COLORS.brushedTitanium,
                },
                {
                  label: 'Cumulative pips',
                  val: `+${pips.toLocaleString('en-US')}`,
                  color: COLORS.verifiedJade,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  style={{
                    padding: '18px 20px',
                    borderRadius: 12,
                    backgroundColor: rgba('obsidianVault', 0.58),
                    border: `1px solid ${rgba('brushedTitanium', 0.12)}`,
                  }}
                >
                  <div style={{ fontFamily: fonts.body, fontSize: 15, color: COLORS.mutedSlate }}>
                    {item.label}
                  </div>
                  <div
                    style={{
                      fontFamily: fonts.mono,
                      fontSize: 34,
                      fontWeight: 700,
                      color: item.color,
                      marginTop: 6,
                      ...TYPOGRAPHY.tabularStyle,
                    }}
                  >
                    {item.val}
                  </div>
                </div>
              ))}
            </div>

            <div
              style={{
                paddingTop: 18,
                borderTop: `1px solid ${rgba('brushedTitanium', 0.14)}`,
                display: 'flex',
                justifyContent: 'space-between',
                fontFamily: fonts.body,
                fontSize: 18,
                color: COLORS.mutedSlate,
              }}
            >
              <span>Verify this now</span>
              <span style={{ fontFamily: fonts.mono, color: COLORS.verifiedJade, fontWeight: 600 }}>
                {BRAND.myfxbookLabel}
              </span>
            </div>
          </GlassPanel>
        </ActStage>
      </Sequence>

      {/* ACT 3: BrokerVaultCard */}
      <Sequence from={285} durationInFrames={105}>
        <ActStage duration={105} fadeOut={false}>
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
