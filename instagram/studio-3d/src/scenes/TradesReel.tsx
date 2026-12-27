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
  type Sentiment,
} from '../theme/tokens';
import type { ReelPayload } from '../types/reelProps';
import {
  CandlestickStage3D,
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

export const TradesReel: React.FC<ReelPayload> = (props) => {
  const fonts = loadStudioFonts();
  const frame = useCurrentFrame();

  const trades5 = (props.history ?? []).slice(-5);
  const netTotal = trades5.reduce(
    (acc, tr) => acc + Number(tr.profit ?? 0) + Number(tr.commission ?? 0),
    0
  );
  const wins = trades5.filter(
    (tr) => Number(tr.profit ?? 0) + Number(tr.commission ?? 0) > 0
  ).length;
  const losses = trades5.length - wins;
  const primarySymbol = trades5[0]?.symbol || 'XAUUSD';

  const netSentiment: Sentiment = sentimentFromValue(netTotal);
  const stageSentiment: Sentiment = frame >= 355 ? 'neutral' : netSentiment;

  const resolveCamera = (): CameraRigPreset => {
    if (props.cameraPreset === 'desk') return 'desk';
    if (props.cameraPreset === 'hero') return 'hero';
    if (frame < 250) return 'chart-glide';
    if (frame < 355) return 'cinematic';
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
        {frame < 250 && (
          <CandlestickStage3D
            candles={props.ohlc}
            trades={trades5}
            position={[0, -0.05, 0.2]}
            height={2.2}
            startFrame={0}
            revealDurationFrames={95}
            showPlinth={true}
          />
        )}

        {frame >= 250 && frame < 355 && (
          <group>
            <GlassMonolith3D
              position={[-0.6, 0.25, -0.85]}
              rotation={[0.05, 0.24, -0.02]}
              width={3.4}
              height={3.5}
              depth={0.24}
              sentiment={netSentiment}
              delayFrames={250}
            />
            <GlassMonolith3D
              position={[1.15, -0.45, -1.7]}
              rotation={[-0.04, -0.3, 0.02]}
              width={2.0}
              height={2.2}
              depth={0.18}
              sentiment="neutral"
              delayFrames={258}
            />
          </group>
        )}

        {frame >= 355 && (
          <GlassMonolith3D
            position={[0.65, 0.35, -1.3]}
            rotation={[0.06, -0.28, 0.02]}
            width={3.1}
            height={3.5}
            depth={0.22}
            sentiment="neutral"
            delayFrames={355}
          />
        )}
      </StudioStage3D>

      {/* ACT 1: 3D CandlestickStage3D + BUY Jade Pyramids & EXIT Gold Prisms */}
      <Sequence from={0} durationInFrames={250}>
        <ActStage duration={250}>
          <GlassPanel
            sentiment={netSentiment}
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
                    fontSize: 36,
                    fontWeight: 700,
                    letterSpacing: TYPOGRAPHY.tracking.tight,
                    color: COLORS.brushedTitanium,
                  }}
                >
                  Last 5 Live Trades
                </div>
                <div style={{ fontFamily: fonts.body, fontSize: 17, color: COLORS.mutedSlate, marginTop: 2 }}>
                  Verified execution tape on {BRAND.myfxbookLabel}
                </div>
              </div>
              <div
                style={{
                  padding: '8px 14px',
                  borderRadius: 8,
                  backgroundColor: rgba('bullionGold', 0.14),
                  border: `1px solid ${rgba('bullionGold', 0.42)}`,
                  fontFamily: fonts.mono,
                  fontSize: 20,
                  fontWeight: 700,
                  color: COLORS.bullionGold,
                }}
              >
                {primarySymbol}
              </div>
            </div>
          </GlassPanel>

          {/* Center clear window showing the 3D CandlestickStage3D */}
          <div style={{ flex: 1 }} />

          <GlassPanel
            sentiment="neutral"
            accentEdge="none"
            variant="deep"
            padding="18px 24px"
            delayFrames={12}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span
                    style={{
                      width: 11,
                      height: 11,
                      backgroundColor: COLORS.verifiedJade,
                      transform: 'rotate(45deg)',
                      display: 'inline-block',
                    }}
                  />
                  <span style={{ fontFamily: fonts.mono, fontSize: 16, color: COLORS.brushedTitanium }}>
                    ENTRY
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span
                    style={{
                      width: 11,
                      height: 11,
                      backgroundColor: COLORS.bullionGold,
                      transform: 'rotate(45deg)',
                      display: 'inline-block',
                    }}
                  />
                  <span style={{ fontFamily: fonts.mono, fontSize: 16, color: COLORS.brushedTitanium }}>
                    EXIT
                  </span>
                </div>
              </div>

              <div
                style={{
                  fontFamily: fonts.mono,
                  fontSize: 22,
                  fontWeight: 700,
                  color: netTotal >= 0 ? COLORS.verifiedJade : COLORS.drawdownCrimson,
                  ...TYPOGRAPHY.tabularStyle,
                }}
              >
                {wins}W / {losses}L &nbsp; {netTotal >= 0 ? '+' : '−'}${Math.abs(netTotal).toFixed(2)}
              </div>
            </div>
          </GlassPanel>
        </ActStage>
      </Sequence>

      {/* ACT 2: Net P&L + W/L Volumetric Reveal */}
      <Sequence from={250} durationInFrames={105}>
        <ActStage duration={105}>
          <GlassPanel
            sentiment={netSentiment}
            accentEdge="top"
            variant="deep"
            padding="32px 34px"
            delayFrames={4}
          >
            <div style={{ fontFamily: fonts.body, fontSize: 18, color: COLORS.mutedSlate, marginBottom: 6 }}>
              Net realized P&L ({trades5.length} closed trades incl. commission)
            </div>
            <TelemetryOdometer
              value={netTotal}
              prefix="$"
              decimals={2}
              showSign={true}
              polarityColor={true}
              fontSize={96}
              delayFrames={6}
              durationFrames={34}
            />
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: 18,
                paddingTop: 16,
                borderTop: `1px solid ${rgba('brushedTitanium', 0.14)}`,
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
                {wins} Wins / {losses} Losses
              </span>
              <span style={{ fontFamily: fonts.mono, fontSize: 17, color: COLORS.bullionGold }}>
                {BRAND.brokerUrl}
              </span>
            </div>
          </GlassPanel>

          <GlassPanel
            sentiment="neutral"
            accentEdge="none"
            variant="subtle"
            padding="18px 22px"
            delayFrames={14}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {trades5.map((tr, idx) => {
                const net = Number(tr.profit ?? 0) + Number(tr.commission ?? 0);
                const pos = net >= 0;
                return (
                  <div
                    key={`${tr.symbol}-${idx}`}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1.1fr 0.7fr 1fr 1fr',
                      alignItems: 'center',
                      fontFamily: fonts.mono,
                      fontSize: 17,
                      padding: '8px 12px',
                      borderRadius: 8,
                      backgroundColor: rgba('obsidianVault', 0.52),
                      ...TYPOGRAPHY.tabularStyle,
                    }}
                  >
                    <span style={{ fontWeight: 700, color: COLORS.brushedTitanium }}>{tr.symbol}</span>
                    <span style={{ color: COLORS.mutedSlate }}>{tr.action.toUpperCase()}</span>
                    <span style={{ color: COLORS.mutedSlate }}>
                      {tr.pips >= 0 ? '+' : ''}{Number(tr.pips ?? 0).toFixed(0)} pips
                    </span>
                    <span
                      style={{
                        textAlign: 'right',
                        fontWeight: 700,
                        color: pos ? COLORS.verifiedJade : COLORS.drawdownCrimson,
                      }}
                    >
                      {pos ? '+' : '−'}${Math.abs(net).toFixed(2)}
                    </span>
                  </div>
                );
              })}
            </div>
          </GlassPanel>
        </ActStage>
      </Sequence>

      {/* ACT 3: BrokerVaultCard */}
      <Sequence from={355} durationInFrames={95}>
        <ActStage duration={95} fadeOut={false}>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
            <BrokerVaultCard delayFrames={4} />
          </div>
        </ActStage>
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
