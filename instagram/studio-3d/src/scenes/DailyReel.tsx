import React from 'react';
import {
  AbsoluteFill,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  BRAND,
  COLORS,
  SAFE_ZONE,
  SENTIMENT_PALETTE,
  SPRING_CONFIGS,
  TYPOGRAPHY,
  loadStudioFonts,
  rgba,
  sentimentFromValue,
  type Sentiment,
} from '../theme/tokens';
import type { ReelPayload } from '../types/reelProps';
import {
  EquityRibbon3D,
  GlassMonolith3D,
  StudioStage3D,
  type CameraRigPreset,
} from '../components/3d';
import {
  BrandChrome,
  BrokerVaultCard,
  GlassPanel,
  LiveTicker3D,
  SafeZoneOverlay,
  TelemetryOdometer,
} from '../components/hud';

function actOpacity(frame: number, duration: number, fadeIn = 12, fadeOut = 10): number {
  const inAlpha =
    fadeIn > 0
      ? interpolate(frame, [0, fadeIn], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 1;
  const outAlpha =
    fadeOut > 0
      ? interpolate(frame, [duration - fadeOut, duration], [1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 1;
  return Math.min(inAlpha, outAlpha);
}

const ActFade: React.FC<{
  duration: number;
  fadeOut?: boolean;
  children: React.ReactNode;
}> = ({ duration, fadeOut = true, children }) => {
  const frame = useCurrentFrame();
  const alpha = actOpacity(frame, duration, 12, fadeOut ? 10 : 0);
  return (
    <AbsoluteFill
      style={{
        opacity: alpha,
        left: SAFE_ZONE.left,
        right: SAFE_ZONE.right,
        top: 300,
        bottom: 468,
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

export const DailyReel: React.FC<ReelPayload> = (props) => {
  const fonts = loadStudioFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const acct = props.account;
  const balance = Number(acct.balance ?? 0);
  const equity = Number(acct.equity ?? balance);
  const dailyPct = Number(acct.todayDaily || acct.daily || 0);
  const winRate = Number(acct.winRate ?? 0);
  const pf = Number(acct.profitFactor ?? 0);
  const pips = Math.round(Number(acct.pips ?? 0));
  const openTrades = (props.openTrades ?? []).slice(0, 5);
  const recoveryDay = props.recoveryDay ?? 0;

  const dailySentiment: Sentiment = sentimentFromValue(dailyPct);
  const stageSentiment: Sentiment =
    frame >= 335 ? 'neutral' : dailySentiment === 'neutral' ? 'positive' : dailySentiment;

  // Act boundaries (420 frames = 14s @ 30fps)
  // Act 1: 0-125 Vault Hero | Act 2: 125-245 EquityRibbon3D | Act 3: 245-335 Open Positions | Act 4: 335-420 BrokerVaultCard
  const resolveCamera = (): CameraRigPreset => {
    if (props.cameraPreset === 'desk') return 'desk';
    if (props.cameraPreset === 'hero') return 'hero';
    if (frame < 125) return 'cinematic';
    if (frame < 245) return 'orbit';
    if (frame < 335) return 'desk';
    return 'vault-low';
  };

  const pulse = 0.65 + 0.35 * Math.sin((frame / fps) * 5.2);
  const pnlPalette = SENTIMENT_PALETTE[dailySentiment];

  const heroSlide = spring({
    frame,
    fps,
    config: SPRING_CONFIGS.monolith,
  });

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.obsidianVault }}>
      {/* Single deterministic WebGL Studio Stage across all 4 acts */}
      <StudioStage3D
        sentiment={stageSentiment}
        cameraPreset={resolveCamera()}
        showOrbitalRings={true}
        showFloorGrid={true}
        showDustMotes={true}
      >
        {frame < 125 && (
          <group>
            <GlassMonolith3D
              position={[-0.55, 0.35, -0.5]}
              rotation={[0.06, 0.24, -0.02]}
              width={3.1}
              height={3.6}
              depth={0.24}
              sentiment={stageSentiment}
              delayFrames={0}
            />
            <GlassMonolith3D
              position={[1.15, -0.45, -1.6]}
              rotation={[-0.04, -0.32, 0.03]}
              width={2.1}
              height={2.5}
              depth={0.18}
              sentiment="neutral"
              delayFrames={8}
            />
          </group>
        )}

        {frame >= 125 && frame < 245 && (
          <EquityRibbon3D
            dailyGain={props.dailyGain}
            sentiment={dailySentiment === 'neutral' ? 'positive' : dailySentiment}
            position={[0, -0.1, 0.2]}
            height={2.05}
            startFrame={125}
            drawDurationFrames={84}
            metric="profit"
            showPlinth={true}
          />
        )}

        {frame >= 245 && frame < 335 && (
          <group>
            <GlassMonolith3D
              position={[0, 0.1, -0.85]}
              rotation={[0.04, -0.16, 0]}
              width={3.8}
              height={3.4}
              depth={0.22}
              sentiment={stageSentiment}
              delayFrames={245}
            />
          </group>
        )}

        {frame >= 335 && (
          <group>
            <GlassMonolith3D
              position={[0.75, 0.45, -1.35]}
              rotation={[0.08, -0.3, 0.02]}
              width={3.0}
              height={3.6}
              depth={0.22}
              sentiment="neutral"
              delayFrames={335}
            />
            <GlassMonolith3D
              position={[-1.2, -0.55, -2.0]}
              rotation={[-0.05, 0.34, -0.02]}
              width={2.0}
              height={2.2}
              depth={0.18}
              sentiment="positive"
              delayFrames={342}
            />
          </group>
        )}
      </StudioStage3D>

      {/* ACT 1: 3D Vault Hero + Balance Odometer + Daily % */}
      <Sequence from={0} durationInFrames={125}>
        <ActFade duration={125}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 9,
                  padding: '8px 16px',
                  borderRadius: 8,
                  backgroundColor: rgba('drawdownCrimson', 0.18),
                  border: `1px solid ${rgba('drawdownCrimson', 0.52)}`,
                }}
              >
                <span
                  style={{
                    width: 9,
                    height: 9,
                    borderRadius: '50%',
                    backgroundColor: COLORS.drawdownCrimson,
                    opacity: pulse,
                    boxShadow: `0 0 12px ${COLORS.drawdownCrimson}`,
                  }}
                />
                <span
                  style={{
                    fontFamily: fonts.mono,
                    fontSize: 17,
                    fontWeight: 700,
                    color: COLORS.brushedTitanium,
                    letterSpacing: '0.06em',
                  }}
                >
                  LIVE ACCOUNT
                </span>
              </span>
              {recoveryDay > 0 && (
                <span
                  style={{
                    padding: '8px 14px',
                    borderRadius: 8,
                    backgroundColor: rgba('bullionGold', 0.14),
                    border: `1px solid ${rgba('bullionGold', 0.4)}`,
                    fontFamily: fonts.mono,
                    fontSize: 16,
                    fontWeight: 600,
                    color: COLORS.bullionGold,
                    ...TYPOGRAPHY.tabularStyle,
                  }}
                >
                  Rebuild Day {recoveryDay}
                </span>
              )}
            </div>

            <div
              style={{
                fontFamily: fonts.display,
                fontSize: 42,
                fontWeight: 600,
                letterSpacing: TYPOGRAPHY.tracking.tight,
                color: COLORS.brushedTitanium,
                transform: `translateY(${interpolate(heroSlide, [0, 1], [18, 0]).toFixed(1)}px)`,
              }}
            >
              {props.headlineOverride ?? 'Daily Live Balance'}
            </div>
          </div>

          <GlassPanel
            sentiment={dailySentiment}
            accentEdge="top"
            variant="deep"
            padding="34px 36px"
            delayFrames={4}
          >
            <div
              style={{
                fontFamily: fonts.body,
                fontSize: 19,
                fontWeight: 500,
                color: COLORS.mutedSlate,
                marginBottom: 8,
              }}
            >
              Verified account balance ({acct.currency || 'USD'})
            </div>

            <TelemetryOdometer
              value={balance}
              prefix="$"
              decimals={2}
              fontSize={96}
              color={COLORS.brushedTitanium}
              delayFrames={6}
              durationFrames={36}
            />

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginTop: 24,
                paddingTop: 22,
                borderTop: `1px solid ${rgba('brushedTitanium', 0.14)}`,
              }}
            >
              <div>
                <div
                  style={{
                    fontFamily: fonts.body,
                    fontSize: 16,
                    color: COLORS.mutedSlate,
                    marginBottom: 4,
                  }}
                >
                  Session change
                </div>
                <TelemetryOdometer
                  value={dailyPct}
                  suffix="%"
                  decimals={2}
                  showSign={true}
                  polarityColor={true}
                  fontSize={52}
                  delayFrames={18}
                  durationFrames={34}
                />
              </div>

              <div
                style={{
                  textAlign: 'right',
                  padding: '12px 18px',
                  borderRadius: 10,
                  backgroundColor: pnlPalette.tint,
                  border: `1px solid ${rgba('brushedTitanium', 0.14)}`,
                }}
              >
                <div
                  style={{
                    fontFamily: fonts.body,
                    fontSize: 15,
                    color: COLORS.mutedSlate,
                    marginBottom: 4,
                  }}
                >
                  Floating equity
                </div>
                <div
                  style={{
                    fontFamily: fonts.mono,
                    fontSize: 28,
                    fontWeight: 700,
                    color: COLORS.brushedTitanium,
                    ...TYPOGRAPHY.tabularStyle,
                  }}
                >
                  ${equity.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              </div>
            </div>
          </GlassPanel>
        </ActFade>
      </Sequence>

      {/* ACT 2: 3D Volumetric EquityRibbon3D Crane Push-In */}
      <Sequence from={125} durationInFrames={120}>
        <ActFade duration={120}>
          <GlassPanel
            sentiment={dailySentiment === 'neutral' ? 'positive' : dailySentiment}
            accentEdge="left"
            variant="subtle"
            padding="22px 26px"
            delayFrames={0}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                gap: 16,
              }}
            >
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
                  Live Equity Trajectory
                </div>
                <div
                  style={{
                    fontFamily: fonts.body,
                    fontSize: 18,
                    color: COLORS.mutedSlate,
                    marginTop: 4,
                  }}
                >
                  Cumulative daily performance from {BRAND.myfxbookLabel}
                </div>
              </div>
              <div
                style={{
                  fontFamily: fonts.mono,
                  fontSize: 22,
                  fontWeight: 700,
                  color: COLORS.bullionGold,
                  ...TYPOGRAPHY.tabularStyle,
                }}
              >
                {props.dailyGain.length} sessions
              </div>
            </div>
          </GlassPanel>

          {/* Center viewport intentionally kept unobstructed for the 3D EquityRibbon3D */}
          <div style={{ flex: 1 }} />

          <GlassPanel
            sentiment="neutral"
            accentEdge="none"
            variant="deep"
            padding="20px 26px"
            delayFrames={12}
          >
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: 14,
              }}
            >
              <div>
                <div style={{ fontFamily: fonts.body, fontSize: 15, color: COLORS.mutedSlate }}>
                  Win rate
                </div>
                <div
                  style={{
                    fontFamily: fonts.mono,
                    fontSize: 28,
                    fontWeight: 700,
                    color: COLORS.verifiedJade,
                    ...TYPOGRAPHY.tabularStyle,
                  }}
                >
                  {winRate > 0 ? `${winRate.toFixed(0)}%` : 'Verified'}
                </div>
              </div>
              <div>
                <div style={{ fontFamily: fonts.body, fontSize: 15, color: COLORS.mutedSlate }}>
                  Profit factor
                </div>
                <div
                  style={{
                    fontFamily: fonts.mono,
                    fontSize: 28,
                    fontWeight: 700,
                    color: pf >= 1 ? COLORS.verifiedJade : COLORS.drawdownCrimson,
                    ...TYPOGRAPHY.tabularStyle,
                  }}
                >
                  {pf.toFixed(2)}
                </div>
              </div>
              <div>
                <div style={{ fontFamily: fonts.body, fontSize: 15, color: COLORS.mutedSlate }}>
                  Total pips
                </div>
                <div
                  style={{
                    fontFamily: fonts.mono,
                    fontSize: 28,
                    fontWeight: 700,
                    color: COLORS.brushedTitanium,
                    ...TYPOGRAPHY.tabularStyle,
                  }}
                >
                  +{pips.toLocaleString('en-US')}
                </div>
              </div>
            </div>
          </GlassPanel>
        </ActFade>
      </Sequence>

      {/* ACT 3: Open Positions Telemetry */}
      <Sequence from={245} durationInFrames={90}>
        <ActFade duration={90}>
          <div style={{ marginBottom: 14 }}>
            <div
              style={{
                fontFamily: fonts.display,
                fontSize: 38,
                fontWeight: 700,
                letterSpacing: TYPOGRAPHY.tracking.tight,
                color: COLORS.brushedTitanium,
              }}
            >
              Open Book Telemetry
            </div>
            <div
              style={{
                fontFamily: fonts.body,
                fontSize: 19,
                color: COLORS.mutedSlate,
                marginTop: 4,
              }}
            >
              {recoveryDay > 0
                ? `Day ${recoveryDay}/180 — every live position published`
                : 'Every active position synced directly from Myfxbook'}
            </div>
          </div>

          <GlassPanel
            sentiment={stageSentiment}
            accentEdge="top"
            variant="deep"
            padding="26px 28px"
            delayFrames={4}
            style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {openTrades.length > 0 ? (
                openTrades.map((trade, idx) => {
                  const pos = trade.profit >= 0;
                  const rowColor = pos ? COLORS.verifiedJade : COLORS.drawdownCrimson;
                  return (
                    <div
                      key={`${trade.symbol}-${idx}`}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '1.2fr 0.8fr 0.9fr 1.1fr',
                        alignItems: 'center',
                        padding: '14px 16px',
                        borderRadius: 10,
                        backgroundColor: rgba('obsidianVault', 0.52),
                        border: `1px solid ${rgba('brushedTitanium', 0.1)}`,
                      }}
                    >
                      <span
                        style={{
                          fontFamily: fonts.display,
                          fontSize: 22,
                          fontWeight: 700,
                          color: COLORS.brushedTitanium,
                        }}
                      >
                        {trade.symbol}
                      </span>
                      <span
                        style={{
                          fontFamily: fonts.mono,
                          fontSize: 16,
                          fontWeight: 600,
                          color:
                            trade.action.toLowerCase() === 'buy'
                              ? COLORS.verifiedJade
                              : COLORS.drawdownCrimson,
                        }}
                      >
                        {trade.action.toUpperCase()}
                      </span>
                      <span
                        style={{
                          fontFamily: fonts.mono,
                          fontSize: 16,
                          color: COLORS.mutedSlate,
                          ...TYPOGRAPHY.tabularStyle,
                        }}
                      >
                        {trade.sizing?.value ?? '0.01'} lot
                      </span>
                      <span
                        style={{
                          fontFamily: fonts.mono,
                          fontSize: 22,
                          fontWeight: 700,
                          textAlign: 'right',
                          color: rowColor,
                          ...TYPOGRAPHY.tabularStyle,
                        }}
                      >
                        {pos ? '+' : '−'}${Math.abs(trade.profit).toFixed(2)}
                      </span>
                    </div>
                  );
                })
              ) : (
                <div
                  style={{
                    padding: '48px 24px',
                    textAlign: 'center',
                    fontFamily: fonts.display,
                    fontSize: 28,
                    color: COLORS.brushedTitanium,
                  }}
                >
                  Flat book — no open positions
                </div>
              )}
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingTop: 18,
                marginTop: 14,
                borderTop: `1px solid ${rgba('brushedTitanium', 0.14)}`,
                fontFamily: fonts.mono,
                fontSize: 17,
                color: COLORS.mutedSlate,
                ...TYPOGRAPHY.tabularStyle,
              }}
            >
              <span>Verify live account</span>
              <span style={{ color: COLORS.verifiedJade, fontWeight: 600 }}>
                {BRAND.myfxbookLabel}
              </span>
            </div>
          </GlassPanel>
        </ActFade>
      </Sequence>

      {/* ACT 4: IC Markets BrokerVaultCard */}
      <Sequence from={335} durationInFrames={85}>
        <ActFade duration={85} fadeOut={false}>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
            <BrokerVaultCard delayFrames={4} />
          </div>
        </ActFade>
      </Sequence>

      <LiveTicker3D
        openTrades={props.openTrades}
        history={props.history}
        account={props.account}
      />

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
