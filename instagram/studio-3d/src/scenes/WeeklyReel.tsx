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

export const WeeklyReel: React.FC<ReelPayload> = (props) => {
  const fonts = loadStudioFonts();
  const frame = useCurrentFrame();

  const acct = props.account;
  const gain = Number(acct.gain ?? 0);
  const hasWeekly = props.weeklyGain !== null && props.weeklyGain !== undefined;
  const heroVal = hasWeekly ? Number(props.weeklyGain) : gain;
  const heroLabel = hasWeekly ? 'This Week' : 'Total Return';
  const heroSentiment: Sentiment = sentimentFromValue(heroVal);
  const stageSentiment: Sentiment = frame >= 335 ? 'neutral' : heroSentiment;

  const balance = Number(acct.balance ?? 0);
  const winRate = Number(acct.winRate ?? 0);
  const pf = Number(acct.profitFactor ?? 0);
  const pips = Math.round(Number(acct.pips ?? 0));
  const trades = Math.round(Number(acct.trades ?? 0));
  const recoveryDay = props.recoveryDay ?? 0;

  const resolveCamera = (): CameraRigPreset => {
    if (props.cameraPreset === 'desk') return 'desk';
    if (props.cameraPreset === 'hero') return 'hero';
    if (frame < 125) return 'cinematic';
    if (frame < 240) return 'orbit';
    if (frame < 335) return 'desk';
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
        {frame < 125 && (
          <group>
            <GlassMonolith3D
              position={[0.45, 0.25, -0.55]}
              rotation={[0.05, -0.26, 0.02]}
              width={3.3}
              height={3.5}
              depth={0.24}
              sentiment={heroSentiment}
              delayFrames={0}
            />
            <GlassMonolith3D
              position={[-1.25, -0.45, -1.65]}
              rotation={[-0.04, 0.3, -0.02]}
              width={2.0}
              height={2.3}
              depth={0.18}
              sentiment="neutral"
              delayFrames={10}
            />
          </group>
        )}

        {frame >= 125 && frame < 240 && (
          <EquityRibbon3D
            dailyGain={props.dailyGain}
            sentiment={heroSentiment}
            position={[0, -0.1, 0.15]}
            height={2.05}
            startFrame={125}
            drawDurationFrames={80}
            metric="profit"
            showPlinth={true}
          />
        )}

        {frame >= 240 && frame < 335 && (
          <GlassMonolith3D
            position={[0, 0.15, -0.9]}
            rotation={[0.04, 0.18, 0]}
            width={3.8}
            height={3.6}
            depth={0.24}
            sentiment={heroSentiment}
            delayFrames={240}
          />
        )}

        {frame >= 335 && (
          <GlassMonolith3D
            position={[-0.7, 0.3, -1.3]}
            rotation={[0.06, 0.28, -0.02]}
            width={3.1}
            height={3.5}
            depth={0.22}
            sentiment="neutral"
            delayFrames={335}
          />
        )}
      </StudioStage3D>

      {/* ACT 1: Spring Weekly Return Hero */}
      <Sequence from={0} durationInFrames={125}>
        <ActStage duration={125}>
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                padding: '8px 16px',
                borderRadius: 8,
                backgroundColor: rgba('sovereignNavy', 0.78),
                border: `1px solid ${rgba('bullionGold', 0.38)}`,
                fontFamily: fonts.mono,
                fontSize: 16,
                fontWeight: 600,
                color: COLORS.bullionGold,
                marginBottom: 14,
              }}
            >
              Weekly Performance Audit
            </div>
            <div
              style={{
                fontFamily: fonts.display,
                fontSize: 46,
                fontWeight: 700,
                letterSpacing: TYPOGRAPHY.tracking.display,
                color: COLORS.brushedTitanium,
              }}
            >
              {props.headlineOverride ?? heroLabel}
            </div>
          </div>

          <GlassPanel
            sentiment={heroSentiment}
            accentEdge="top"
            variant="deep"
            padding="38px 36px"
            delayFrames={5}
          >
            <div
              style={{
                fontFamily: fonts.body,
                fontSize: 19,
                color: COLORS.mutedSlate,
                marginBottom: 10,
              }}
            >
              {hasWeekly ? 'Verified weekly realized return' : 'Verified account total return'}
            </div>

            <TelemetryOdometer
              value={heroVal}
              suffix="%"
              decimals={2}
              showSign={true}
              polarityColor={true}
              fontSize={114}
              delayFrames={6}
              durationFrames={38}
              springPreset="snappy"
            />

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: 26,
                paddingTop: 20,
                borderTop: `1px solid ${rgba('brushedTitanium', 0.14)}`,
                fontFamily: fonts.mono,
                fontSize: 18,
                color: COLORS.mutedSlate,
                ...TYPOGRAPHY.tabularStyle,
              }}
            >
              <span>
                {winRate > 0 ? `Win Rate ${winRate.toFixed(0)}%` : BRAND.myfxbookLabel}
              </span>
              <span style={{ color: COLORS.brushedTitanium, fontWeight: 600 }}>
                +{pips.toLocaleString('en-US')} pips
              </span>
            </div>
          </GlassPanel>
        </ActStage>
      </Sequence>

      {/* ACT 2: 3D EquityRibbon3D */}
      <Sequence from={125} durationInFrames={115}>
        <ActStage duration={115}>
          <GlassPanel
            sentiment={heroSentiment}
            accentEdge="left"
            variant="subtle"
            padding="22px 26px"
            delayFrames={0}
          >
            <div
              style={{
                fontFamily: fonts.display,
                fontSize: 34,
                fontWeight: 700,
                letterSpacing: TYPOGRAPHY.tracking.tight,
                color: COLORS.brushedTitanium,
              }}
            >
              Sculpted Equity Curve
            </div>
            <div
              style={{
                fontFamily: fonts.body,
                fontSize: 18,
                color: COLORS.mutedSlate,
                marginTop: 4,
              }}
            >
              Audited daily curve directly from {BRAND.myfxbookLabel}
            </div>
          </GlassPanel>

          <div style={{ flex: 1 }} />

          <GlassPanel
            sentiment="neutral"
            accentEdge="none"
            variant="deep"
            padding="20px 26px"
            delayFrames={10}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontFamily: fonts.body, fontSize: 18, color: COLORS.mutedSlate }}>
                Current balance
              </span>
              <span
                style={{
                  fontFamily: fonts.mono,
                  fontSize: 32,
                  fontWeight: 700,
                  color: COLORS.brushedTitanium,
                  ...TYPOGRAPHY.tabularStyle,
                }}
              >
                ${balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </GlassPanel>
        </ActStage>
      </Sequence>

      {/* ACT 3: Verified Stats Glass Slab */}
      <Sequence from={240} durationInFrames={95}>
        <ActStage duration={95}>
          <div>
            <div
              style={{
                fontFamily: fonts.display,
                fontSize: 40,
                fontWeight: 700,
                letterSpacing: TYPOGRAPHY.tracking.tight,
                color: COLORS.brushedTitanium,
              }}
            >
              Verified Ledger Stats
            </div>
            {recoveryDay > 0 && (
              <div
                style={{
                  fontFamily: fonts.body,
                  fontSize: 19,
                  color: COLORS.bullionGold,
                  marginTop: 6,
                }}
              >
                Day {recoveryDay}/180 — rebuilding in public
              </div>
            )}
          </div>

          <GlassPanel
            sentiment={heroSentiment}
            accentEdge="top"
            variant="deep"
            padding="30px 32px"
            delayFrames={4}
          >
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 20,
              }}
            >
              {[
                {
                  label: 'Account balance',
                  val: `$${balance.toLocaleString('en-US', { maximumFractionDigits: 0 })}`,
                  color: COLORS.brushedTitanium,
                },
                {
                  label: trades > 0 ? `Win rate (${trades.toLocaleString()} trades)` : 'Win rate',
                  val: winRate > 0 ? `${winRate.toFixed(0)}%` : 'See Myfxbook',
                  color: COLORS.verifiedJade,
                },
                {
                  label: 'Profit factor',
                  val: pf.toFixed(2),
                  color: pf >= 1 ? COLORS.verifiedJade : COLORS.drawdownCrimson,
                },
                {
                  label: 'Cumulative pips',
                  val: `+${pips.toLocaleString('en-US')}`,
                  color: COLORS.bullionGold,
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  style={{
                    padding: '20px 22px',
                    borderRadius: 12,
                    backgroundColor: rgba('obsidianVault', 0.56),
                    border: `1px solid ${rgba('brushedTitanium', 0.12)}`,
                  }}
                >
                  <div
                    style={{
                      fontFamily: fonts.body,
                      fontSize: 16,
                      color: COLORS.mutedSlate,
                      marginBottom: 8,
                    }}
                  >
                    {stat.label}
                  </div>
                  <div
                    style={{
                      fontFamily: fonts.mono,
                      fontSize: 36,
                      fontWeight: 700,
                      color: stat.color,
                      ...TYPOGRAPHY.tabularStyle,
                    }}
                  >
                    {stat.val}
                  </div>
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
                fontFamily: fonts.body,
                fontSize: 18,
                color: COLORS.mutedSlate,
              }}
            >
              <span>Full track record verified</span>
              <span style={{ fontFamily: fonts.mono, color: COLORS.verifiedJade, fontWeight: 600 }}>
                {BRAND.myfxbookLabel}
              </span>
            </div>
          </GlassPanel>
        </ActStage>
      </Sequence>

      {/* ACT 4: BrokerVaultCard */}
      <Sequence from={335} durationInFrames={85}>
        <ActStage duration={85} fadeOut={false}>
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
