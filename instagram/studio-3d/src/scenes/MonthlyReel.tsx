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
import { toMonthlyEntries, type ReelPayload } from '../types/reelProps';
import {
  GlassMonolith3D,
  MonthlyBars3D,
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

export const MonthlyReel: React.FC<ReelPayload> = (props) => {
  const fonts = loadStudioFonts();
  const frame = useCurrentFrame();

  const acct = props.account;
  const gain = Number(acct.gain ?? 0);
  const monthlyEntries = toMonthlyEntries(props.monthlyPnl ?? {}, 6);
  const latestMonth = monthlyEntries[monthlyEntries.length - 1];
  const latestVal = latestMonth ? latestMonth.gainPct : Number(acct.monthly ?? 0);
  const sentiment: Sentiment = sentimentFromValue(latestVal);
  const stageSentiment: Sentiment = frame >= 330 ? 'neutral' : sentiment;

  const resolveCamera = (): CameraRigPreset => {
    if (props.cameraPreset === 'desk') return 'desk';
    if (props.cameraPreset === 'hero') return 'hero';
    if (frame < 95) return 'cinematic';
    if (frame < 330) return 'orbit';
    return 'vault-low';
  };

  const monthHeading = latestMonth ? latestMonth.month : (props.asOfDate ?? 'Current Month');

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.obsidianVault }}>
      <StudioStage3D
        sentiment={stageSentiment}
        cameraPreset={resolveCamera()}
        showOrbitalRings={true}
        showFloorGrid={true}
        showDustMotes={true}
      >
        {frame < 95 && (
          <group>
            <GlassMonolith3D
              position={[0, 0.25, -0.6]}
              rotation={[0.05, 0.22, 0]}
              width={3.4}
              height={3.6}
              depth={0.24}
              sentiment={sentiment}
              delayFrames={0}
            />
          </group>
        )}

        {frame >= 95 && frame < 330 && (
          <MonthlyBars3D
            entries={monthlyEntries.length > 0 ? monthlyEntries : undefined}
            monthlyPnl={props.monthlyPnl}
            position={[0, -0.05, 0.2]}
            maxBarHeight={2.0}
            startFrame={95}
            staggerFrames={8}
          />
        )}

        {frame >= 330 && (
          <GlassMonolith3D
            position={[0.6, 0.35, -1.25]}
            rotation={[0.06, -0.28, 0.02]}
            width={3.1}
            height={3.5}
            depth={0.22}
            sentiment="neutral"
            delayFrames={330}
          />
        )}
      </StudioStage3D>

      {/* ACT 1: Monthly P&L Typographic Reveal */}
      <Sequence from={0} durationInFrames={95}>
        <ActStage duration={95}>
          <div>
            <div
              style={{
                display: 'inline-block',
                padding: '8px 16px',
                borderRadius: 8,
                backgroundColor: rgba('sovereignNavy', 0.78),
                border: `1px solid ${rgba('bullionGold', 0.4)}`,
                fontFamily: fonts.mono,
                fontSize: 16,
                fontWeight: 600,
                color: COLORS.bullionGold,
                marginBottom: 14,
              }}
            >
              6-Month Performance Ledger
            </div>
            <div
              style={{
                fontFamily: fonts.display,
                fontSize: 64,
                fontWeight: 700,
                lineHeight: 1.04,
                letterSpacing: TYPOGRAPHY.tracking.display,
                color: COLORS.brushedTitanium,
              }}
            >
              {props.headlineOverride ?? 'Monthly P&L'}
            </div>
          </div>

          <GlassPanel
            sentiment={sentiment}
            accentEdge="top"
            variant="deep"
            padding="34px 36px"
            delayFrames={6}
          >
            <div style={{ fontFamily: fonts.body, fontSize: 19, color: COLORS.mutedSlate, marginBottom: 8 }}>
              Latest closed month ({monthHeading})
            </div>
            <TelemetryOdometer
              value={latestVal}
              suffix="%"
              decimals={1}
              showSign={true}
              polarityColor={true}
              fontSize={106}
              delayFrames={6}
              durationFrames={34}
            />
            <div
              style={{
                marginTop: 20,
                paddingTop: 18,
                borderTop: `1px solid ${rgba('brushedTitanium', 0.14)}`,
                fontFamily: fonts.body,
                fontSize: 18,
                color: COLORS.mutedSlate,
              }}
            >
              Every winning and losing month published on {BRAND.myfxbookLabel}.
            </div>
          </GlassPanel>
        </ActStage>
      </Sequence>

      {/* ACT 2: 3D MonthlyBars3D Rising Monoliths + 6-Month Strip */}
      <Sequence from={95} durationInFrames={235}>
        <ActStage duration={235}>
          <GlassPanel
            sentiment={sentiment}
            accentEdge="left"
            variant="subtle"
            padding="22px 26px"
            delayFrames={0}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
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
                  Last 6 Months — Audited
                </div>
                <div style={{ fontFamily: fonts.body, fontSize: 17, color: COLORS.mutedSlate, marginTop: 4 }}>
                  Verify every month independently on {BRAND.myfxbookLabel}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontFamily: fonts.body, fontSize: 14, color: COLORS.mutedSlate }}>
                  Total account
                </div>
                <div
                  style={{
                    fontFamily: fonts.mono,
                    fontSize: 28,
                    fontWeight: 700,
                    color: gain >= 0 ? COLORS.verifiedJade : COLORS.drawdownCrimson,
                    ...TYPOGRAPHY.tabularStyle,
                  }}
                >
                  {gain >= 0 ? '+' : '−'}
                  {Math.abs(gain).toFixed(1)}%
                </div>
              </div>
            </div>
          </GlassPanel>

          {/* Center clear window showing the 3D rising MonthlyBars3D monoliths */}
          <div style={{ flex: 1 }} />

          <GlassPanel
            sentiment="neutral"
            accentEdge="top"
            variant="deep"
            padding="20px 22px"
            delayFrames={16}
          >
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${Math.max(1, monthlyEntries.length)}, 1fr)`,
                gap: 8,
              }}
            >
              {(monthlyEntries.length > 0
                ? monthlyEntries
                : [{ month: monthHeading, gainPct: latestVal }]
              ).map((entry) => {
                const pos = entry.gainPct >= 0;
                return (
                  <div
                    key={entry.month}
                    style={{
                      padding: '12px 8px',
                      borderRadius: 10,
                      backgroundColor: rgba('obsidianVault', 0.58),
                      border: `1px solid ${rgba(pos ? 'verifiedJade' : 'drawdownCrimson', 0.3)}`,
                      textAlign: 'center',
                    }}
                  >
                    <div
                      style={{
                        fontFamily: fonts.body,
                        fontSize: 14,
                        color: COLORS.mutedSlate,
                        marginBottom: 6,
                      }}
                    >
                      {entry.month}
                    </div>
                    <div
                      style={{
                        fontFamily: fonts.mono,
                        fontSize: 20,
                        fontWeight: 700,
                        color: pos ? COLORS.verifiedJade : COLORS.drawdownCrimson,
                        ...TYPOGRAPHY.tabularStyle,
                      }}
                    >
                      {pos ? '+' : '−'}
                      {Math.abs(entry.gainPct).toFixed(1)}%
                    </div>
                  </div>
                );
              })}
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
