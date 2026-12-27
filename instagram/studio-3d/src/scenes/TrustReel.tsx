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
  WinRateGyro3D,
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

export const TrustReel: React.FC<ReelPayload> = (props) => {
  const fonts = loadStudioFonts();
  const frame = useCurrentFrame();

  const acct = props.account;
  const winRate = Number(acct.winRate ?? 0);
  const pf = Number(acct.profitFactor ?? 0);
  const gain = Number(acct.gain ?? 0);
  const trades = Math.round(Number(acct.trades ?? 0));
  const pips = Math.round(Number(acct.pips ?? 0));
  const gainSign = gain >= 0 ? '+' : '−';

  const heroSentiment: Sentiment =
    winRate === 0 ? 'neutral' : winRate >= 50 ? 'positive' : 'negative';
  const stageSentiment: Sentiment = frame >= 330 ? 'neutral' : heroSentiment;

  const resolveCamera = (): CameraRigPreset => {
    if (props.cameraPreset === 'desk') return 'desk';
    if (props.cameraPreset === 'hero') return 'hero';
    if (frame < 165) return 'cinematic';
    if (frame < 330) return 'desk';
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
        {frame < 165 && (
          winRate > 0 ? (
            <WinRateGyro3D
              winRate={winRate}
              sentiment={heroSentiment}
              position={[0, 0.32, 0.1]}
              startFrame={0}
              showInnerGimbal={true}
            />
          ) : (
            <GlassMonolith3D
              position={[0, 0.2, -0.4]}
              rotation={[0.04, 0.2, 0]}
              width={3.3}
              height={3.6}
              depth={0.24}
              sentiment="neutral"
              delayFrames={0}
            />
          )
        )}

        {frame >= 165 && frame < 330 && (
          <group>
            <GlassMonolith3D
              position={[-0.7, 0.25, -1.0]}
              rotation={[0.05, 0.26, -0.02]}
              width={3.2}
              height={3.4}
              depth={0.22}
              sentiment={gain >= 0 ? 'positive' : 'negative'}
              delayFrames={165}
            />
            <GlassMonolith3D
              position={[1.1, -0.4, -1.8]}
              rotation={[-0.04, -0.28, 0.02]}
              width={2.1}
              height={2.4}
              depth={0.18}
              sentiment="neutral"
              delayFrames={173}
            />
          </group>
        )}

        {frame >= 330 && (
          <GlassMonolith3D
            position={[0.6, 0.3, -1.3]}
            rotation={[0.06, -0.26, 0.02]}
            width={3.1}
            height={3.5}
            depth={0.22}
            sentiment="neutral"
            delayFrames={330}
          />
        )}
      </StudioStage3D>

      {/* ACT 1: 3D WinRateGyro3D Coaxial Sweep (or Verified Myfxbook Monolith when winRate === 0) */}
      <Sequence from={0} durationInFrames={165}>
        <ActStage duration={165}>
          <GlassPanel
            sentiment={heroSentiment}
            accentEdge="left"
            variant="subtle"
            padding="20px 24px"
            delayFrames={0}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div
                  style={{
                    fontFamily: fonts.display,
                    fontSize: 34,
                    fontWeight: 700,
                    letterSpacing: TYPOGRAPHY.tracking.tight,
                    color: COLORS.brushedTitanium,
                  }}
                >
                  {winRate > 0 ? 'Verified Win Rate' : 'Audited Track Record'}
                </div>
                <div style={{ fontFamily: fonts.body, fontSize: 17, color: COLORS.mutedSlate, marginTop: 2 }}>
                  Search &ldquo;Vera Level&rdquo; on {BRAND.myfxbookLabel}
                </div>
              </div>
              {trades > 0 && (
                <div
                  style={{
                    fontFamily: fonts.mono,
                    fontSize: 20,
                    fontWeight: 600,
                    color: COLORS.bullionGold,
                    ...TYPOGRAPHY.tabularStyle,
                  }}
                >
                  {trades.toLocaleString('en-US')} trades
                </div>
              )}
            </div>
          </GlassPanel>

          {/* Center clear window showing the 3D coaxial titanium/jade WinRateGyro3D */}
          <div style={{ flex: 1 }} />

          <GlassPanel
            sentiment={heroSentiment}
            accentEdge="top"
            variant="deep"
            padding="28px 34px"
            delayFrames={10}
          >
            {winRate > 0 ? (
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontFamily: fonts.body, fontSize: 17, color: COLORS.mutedSlate, marginBottom: 4 }}>
                    Live win accuracy
                  </div>
                  <TelemetryOdometer
                    value={winRate}
                    suffix="%"
                    decimals={0}
                    color={COLORS.verifiedJade}
                    fontSize={96}
                    delayFrames={10}
                    durationFrames={48}
                    springPreset="gyro"
                  />
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontFamily: fonts.body, fontSize: 16, color: COLORS.mutedSlate }}>
                    Profit factor
                  </div>
                  <div
                    style={{
                      fontFamily: fonts.mono,
                      fontSize: 44,
                      fontWeight: 700,
                      color: pf >= 1 ? COLORS.verifiedJade : COLORS.drawdownCrimson,
                      ...TYPOGRAPHY.tabularStyle,
                    }}
                  >
                    {pf.toFixed(2)}
                  </div>
                  <div style={{ fontFamily: fonts.body, fontSize: 15, color: COLORS.mutedSlate, marginTop: 4 }}>
                    Shown alongside win rate
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <div
                  style={{
                    fontFamily: fonts.display,
                    fontSize: 44,
                    fontWeight: 700,
                    color: COLORS.verifiedJade,
                    marginBottom: 8,
                  }}
                >
                  {BRAND.myfxbookLabel}
                </div>
                <div style={{ fontFamily: fonts.body, fontSize: 22, color: COLORS.brushedTitanium }}>
                  Search &ldquo;Vera Level&rdquo; on Myfxbook to verify every live trade.
                </div>
              </div>
            )}
          </GlassPanel>
        </ActStage>
      </Sequence>

      {/* ACT 2: Honest Contradiction & Verified Track Record Slab */}
      <Sequence from={165} durationInFrames={165}>
        <ActStage duration={165}>
          <div>
            <div
              style={{
                fontFamily: fonts.display,
                fontSize: 44,
                fontWeight: 700,
                lineHeight: 1.12,
                letterSpacing: TYPOGRAPHY.tracking.display,
                color: COLORS.brushedTitanium,
              }}
            >
              {winRate > 0
                ? `${winRate.toFixed(0)}% win rate. ${gainSign}${Math.abs(gain).toFixed(1)}% return. Both real.`
                : 'Verified Track Record. Zero Cherry-Picking.'}
            </div>
            <div
              style={{
                fontFamily: fonts.body,
                fontSize: 21,
                color: COLORS.bullionGold,
                marginTop: 10,
              }}
            >
              Win rate is nothing without risk control.
            </div>
          </div>

          <GlassPanel
            sentiment={gain >= 0 ? 'positive' : 'negative'}
            accentEdge="top"
            variant="deep"
            padding="28px 32px"
            delayFrames={6}
          >
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: 14,
                marginBottom: 22,
              }}
            >
              {[
                {
                  label: 'Profit Factor',
                  val: pf.toFixed(2),
                  color: pf >= 1 ? COLORS.verifiedJade : COLORS.drawdownCrimson,
                },
                {
                  label: 'Total Pips',
                  val: `+${pips.toLocaleString('en-US')}`,
                  color: COLORS.brushedTitanium,
                },
                {
                  label: 'Total Return',
                  val: `${gainSign}${Math.abs(gain).toFixed(1)}%`,
                  color: gain >= 0 ? COLORS.verifiedJade : COLORS.drawdownCrimson,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  style={{
                    padding: '16px 14px',
                    borderRadius: 10,
                    backgroundColor: rgba('obsidianVault', 0.56),
                    border: `1px solid ${rgba('brushedTitanium', 0.12)}`,
                  }}
                >
                  <div style={{ fontFamily: fonts.body, fontSize: 14, color: COLORS.mutedSlate }}>
                    {item.label}
                  </div>
                  <div
                    style={{
                      fontFamily: fonts.mono,
                      fontSize: 28,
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
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                paddingTop: 18,
                borderTop: `1px solid ${rgba('brushedTitanium', 0.14)}`,
                fontFamily: fonts.body,
                fontSize: 20,
                color: COLORS.brushedTitanium,
              }}
            >
              <div>No screenshots. No cherry-picked months.</div>
              <div style={{ color: COLORS.mutedSlate, fontSize: 18 }}>
                Live account on IC Markets (ASIC + CySEC) — {BRAND.myfxbookLabel}
              </div>
            </div>
          </GlassPanel>
        </ActStage>
      </Sequence>

      {/* ACT 3: BrokerVaultCard */}
      <Sequence from={330} durationInFrames={90}>
        <ActStage duration={90} fadeOut={false}>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
            <BrokerVaultCard delayFrames={4} />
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
