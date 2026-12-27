import React from 'react';
import {
  AbsoluteFill,
  Sequence,
  interpolate,
  useCurrentFrame,
} from 'remotion';
import {
  COLORS,
  SAFE_ZONE,
  TYPOGRAPHY,
  loadStudioFonts,
  rgba,
} from '../theme/tokens';
import {
  defaultReelProps,
  normalizeEduSteps,
  type ReelPayload,
} from '../types/reelProps';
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

function truncateWords(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  return `${text.slice(0, maxChars - 1).trimEnd()}…`;
}

export const EduReel: React.FC<ReelPayload> = (props) => {
  const fonts = loadStudioFonts();
  const frame = useCurrentFrame();

  const edu = props.edu ?? defaultReelProps.edu!;
  const eduType = edu.eduType ?? 'risk';
  const steps = normalizeEduSteps(edu.steps);

  const badgeLabel =
    eduType === 'risk'
      ? `Risk Protocol${edu.rule_num ? ` #${edu.rule_num}` : ''}`
      : eduType === 'pairs'
        ? 'Pair Spotlight'
        : `Trade Setup · ${edu.rr || '1:2.0 R:R'}`;

  const heroTitle =
    props.headlineOverride ??
    (eduType === 'risk'
      ? edu.title || 'Lot Sizing By Balance'
      : eduType === 'pairs'
        ? `${edu.pair || 'XAUUSD'} Execution Playbook`
        : `${edu.pair || 'EURUSD'} ${edu.direction || 'LONG'} Setup`);

  const heroSub =
    eduType === 'risk'
      ? edu.tag || 'Capital preservation comes first.'
      : eduType === 'pairs'
        ? edu.full_name || 'Institutional liquidity and session discipline.'
        : edu.setup_type || edu.timeframe || 'Multi-timeframe confluence execution.';

  const resolveCamera = (): CameraRigPreset => {
    if (props.cameraPreset === 'desk') return 'desk';
    if (props.cameraPreset === 'hero') return 'hero';
    if (frame < 125) return 'cinematic';
    if (frame < 335) return 'desk';
    return 'vault-low';
  };

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.obsidianVault }}>
      <StudioStage3D
        sentiment={frame < 335 ? 'positive' : 'neutral'}
        cameraPreset={resolveCamera()}
        showOrbitalRings={true}
        showFloorGrid={true}
        showDustMotes={true}
      >
        {frame < 125 && (
          <group>
            <GlassMonolith3D
              position={[-0.4, 0.2, -0.55]}
              rotation={[0.06, 0.26, -0.02]}
              width={3.3}
              height={3.6}
              depth={0.24}
              sentiment="positive"
              delayFrames={0}
            />
            <GlassMonolith3D
              position={[1.2, -0.5, -1.6]}
              rotation={[-0.04, -0.32, 0.02]}
              width={2.0}
              height={2.4}
              depth={0.18}
              sentiment="neutral"
              delayFrames={10}
            />
          </group>
        )}

        {frame >= 125 && frame < 335 && (
          <GlassMonolith3D
            position={[0.1, 0.1, -0.95]}
            rotation={[0.04, -0.18, 0]}
            width={3.9}
            height={3.8}
            depth={0.24}
            sentiment="neutral"
            delayFrames={125}
          />
        )}

        {frame >= 335 && (
          <GlassMonolith3D
            position={[-0.7, 0.3, -1.35]}
            rotation={[0.06, 0.28, -0.02]}
            width={3.1}
            height={3.5}
            depth={0.22}
            sentiment="neutral"
            delayFrames={335}
          />
        )}
      </StudioStage3D>

      {/* ACT 1: Kinetic Educational Hero */}
      <Sequence from={0} durationInFrames={125}>
        <ActStage duration={125}>
          <div>
            <div
              style={{
                display: 'inline-block',
                padding: '8px 16px',
                borderRadius: 8,
                backgroundColor: rgba('verifiedJade', 0.16),
                border: `1px solid ${rgba('verifiedJade', 0.45)}`,
                fontFamily: fonts.mono,
                fontSize: 17,
                fontWeight: 600,
                color: COLORS.verifiedJade,
                marginBottom: 18,
              }}
            >
              {badgeLabel}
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
              {heroTitle}
            </div>
          </div>

          <GlassPanel
            sentiment="positive"
            accentEdge="top"
            variant="deep"
            padding="30px 34px"
            delayFrames={8}
          >
            <div
              style={{
                fontFamily: fonts.body,
                fontSize: 24,
                fontWeight: 500,
                lineHeight: 1.45,
                color: COLORS.brushedTitanium,
              }}
            >
              {heroSub}
            </div>
            <div
              style={{
                marginTop: 18,
                paddingTop: 16,
                borderTop: `1px solid ${rgba('brushedTitanium', 0.14)}`,
                fontFamily: fonts.mono,
                fontSize: 16,
                color: COLORS.bullionGold,
              }}
            >
              H4 / H1 / M15 Confluence — Max 1% ATR Risk
            </div>
          </GlassPanel>
        </ActStage>
      </Sequence>

      {/* ACT 2: Structured 3D Knowledge Monolith (risk / pairs / setup) */}
      <Sequence from={125} durationInFrames={210}>
        <ActStage duration={210}>
          <div
            style={{
              fontFamily: fonts.display,
              fontSize: 38,
              fontWeight: 700,
              letterSpacing: TYPOGRAPHY.tracking.tight,
              color: COLORS.brushedTitanium,
            }}
          >
            {eduType === 'risk'
              ? 'Sizing Rule Breakdown'
              : eduType === 'pairs'
                ? `${edu.pair || 'XAUUSD'} Market Profile`
                : '4-Step Execution Sequence'}
          </div>

          {eduType === 'risk' && (
            <GlassPanel
              sentiment="positive"
              accentEdge="top"
              variant="deep"
              padding="32px 34px"
              delayFrames={4}
              style={{ flex: 1, marginTop: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
            >
              <p
                style={{
                  margin: 0,
                  fontFamily: fonts.body,
                  fontSize: 25,
                  lineHeight: 1.5,
                  color: COLORS.brushedTitanium,
                }}
              >
                {truncateWords(
                  edu.body ||
                    'Pros risk a percentage of current balance, never fixed lots. ATR sizing caps exposure before volatility expands.',
                  260
                )}
              </p>

              {edu.example_account && (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 16,
                    marginTop: 24,
                    paddingTop: 22,
                    borderTop: `1px solid ${rgba('brushedTitanium', 0.14)}`,
                  }}
                >
                  <div
                    style={{
                      padding: '18px 20px',
                      borderRadius: 12,
                      backgroundColor: rgba('obsidianVault', 0.6),
                      border: `1px solid ${rgba('brushedTitanium', 0.12)}`,
                    }}
                  >
                    <div style={{ fontFamily: fonts.body, fontSize: 15, color: COLORS.mutedSlate }}>
                      Example account
                    </div>
                    <div
                      style={{
                        fontFamily: fonts.mono,
                        fontSize: 36,
                        fontWeight: 700,
                        color: COLORS.brushedTitanium,
                        marginTop: 4,
                        ...TYPOGRAPHY.tabularStyle,
                      }}
                    >
                      ${edu.example_account.toLocaleString('en-US')}
                    </div>
                  </div>
                  <div
                    style={{
                      padding: '18px 20px',
                      borderRadius: 12,
                      backgroundColor: rgba('verifiedJade', 0.12),
                      border: `1px solid ${rgba('verifiedJade', 0.36)}`,
                    }}
                  >
                    <div style={{ fontFamily: fonts.body, fontSize: 15, color: COLORS.mutedSlate }}>
                      Max risk per trade
                    </div>
                    <div
                      style={{
                        fontFamily: fonts.mono,
                        fontSize: 36,
                        fontWeight: 700,
                        color: COLORS.verifiedJade,
                        marginTop: 4,
                        ...TYPOGRAPHY.tabularStyle,
                      }}
                    >
                      ${(edu.example_risk ?? 10).toLocaleString('en-US')}
                    </div>
                  </div>
                  {edu.example_rr && (
                    <div
                      style={{
                        gridColumn: '1 / -1',
                        fontFamily: fonts.mono,
                        fontSize: 17,
                        color: COLORS.bullionGold,
                      }}
                    >
                      Rule: {edu.example_rr}
                    </div>
                  )}
                </div>
              )}
            </GlassPanel>
          )}

          {eduType === 'pairs' && (
            <GlassPanel
              sentiment="neutral"
              accentEdge="top"
              variant="deep"
              padding="30px 32px"
              delayFrames={4}
              style={{ flex: 1, marginTop: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {[
                  { label: 'Best session', val: edu.best_session || 'London + NY overlap' },
                  { label: 'IC Markets Raw spread', val: edu.avg_spread || '0.0–0.5 pips' },
                  { label: 'Daily volatility', val: edu.volatility || 'Structured session range' },
                ].map((row) => (
                  <div
                    key={row.label}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '16px 18px',
                      borderRadius: 10,
                      backgroundColor: rgba('obsidianVault', 0.56),
                      border: `1px solid ${rgba('brushedTitanium', 0.12)}`,
                    }}
                  >
                    <span style={{ fontFamily: fonts.body, fontSize: 17, color: COLORS.mutedSlate }}>
                      {row.label}
                    </span>
                    <span
                      style={{
                        fontFamily: fonts.mono,
                        fontSize: 19,
                        fontWeight: 600,
                        color: COLORS.brushedTitanium,
                      }}
                    >
                      {row.val}
                    </span>
                  </div>
                ))}
              </div>

              <div
                style={{
                  marginTop: 18,
                  paddingTop: 18,
                  borderTop: `1px solid ${rgba('brushedTitanium', 0.14)}`,
                }}
              >
                <div style={{ fontFamily: fonts.mono, fontSize: 15, color: COLORS.verifiedJade, marginBottom: 8 }}>
                  My execution edge
                </div>
                <div
                  style={{
                    fontFamily: fonts.body,
                    fontSize: 21,
                    lineHeight: 1.46,
                    color: COLORS.brushedTitanium,
                  }}
                >
                  {truncateWords(
                    edu.my_edge ||
                      'Wait for institutional liquidity sweeps during peak overlap. Never chase thin Asian spikes.',
                    220
                  )}
                </div>
              </div>
            </GlassPanel>
          )}

          {eduType === 'setup' && (
            <GlassPanel
              sentiment="positive"
              accentEdge="top"
              variant="deep"
              padding="26px 28px"
              delayFrames={4}
              style={{ flex: 1, marginTop: 16, display: 'flex', flexDirection: 'column', gap: 12 }}
            >
              {(steps.length > 0
                ? steps
                : [
                    { title: 'H4 Bias Confirmed', detail: 'Align with higher-timeframe structure first.' },
                    { title: 'Liquidity Sweep', detail: 'Wait for stop-run and clean snap back inside.' },
                    { title: 'M15 Structure Break', detail: 'Confirm shift with candle close, never guess.' },
                    { title: 'ATR Risk Entry', detail: 'Cap risk at 1% with minimum 1:2.0 R:R.' },
                  ]
              )
                .slice(0, 4)
                .map((step, i) => (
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
                        border: `1px solid ${rgba('verifiedJade', 0.44)}`,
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
                          fontSize: 21,
                          fontWeight: 700,
                          color: COLORS.brushedTitanium,
                          marginBottom: 4,
                        }}
                      >
                        {step.title}
                      </div>
                      <div
                        style={{
                          fontFamily: fonts.body,
                          fontSize: 16.5,
                          lineHeight: 1.38,
                          color: COLORS.mutedSlate,
                        }}
                      >
                        {truncateWords(step.detail, 118)}
                      </div>
                    </div>
                  </div>
                ))}
            </GlassPanel>
          )}
        </ActStage>
      </Sequence>

      {/* ACT 3: Comment BROKER CTA + BrokerVaultCard */}
      <Sequence from={335} durationInFrames={115}>
        <ActStage duration={115} fadeOut={false}>
          <GlassPanel
            sentiment="positive"
            accentEdge="left"
            variant="subtle"
            padding="18px 24px"
            delayFrames={0}
          >
            <div style={{ fontFamily: fonts.display, fontSize: 26, fontWeight: 700, color: COLORS.brushedTitanium }}>
              Comment BROKER for my full IC Markets setup
            </div>
          </GlassPanel>

          <div style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
            <BrokerVaultCard delayFrames={8} compact={true} />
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
