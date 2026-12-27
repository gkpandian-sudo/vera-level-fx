import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Player, type PlayerRef } from '@remotion/player';
import liveSnapshotRaw from '../../../data/vera-snapshot.json';
import { BRAND, VIDEO_CONFIG } from '../src/theme/tokens';
import {
  REEL_DURATIONS_FRAMES,
  REEL_TYPES,
  THUMB_HERO_FRAMES,
  defaultReelProps,
  type CameraPreset,
  type DailyGainPoint,
  type EduPayload,
  type ReelPayload,
  type ReelType,
} from '../src/types/reelProps';
import { REEL_COMPONENT_MAP, REEL_METADATA } from '../src/scenes';

type ScenarioId = 'live' | 'bull-week' | 'xau-streak' | 'drawdown-day';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function deriveMonthlyPnl(dailyGain: DailyGainPoint[]): Record<string, number> {
  const buckets: Record<string, number> = {};
  for (const pt of dailyGain) {
    const parts = pt[0].split('/');
    if (parts.length !== 3) continue;
    const monthIdx = Math.max(0, Math.min(11, parseInt(parts[0], 10) - 1));
    const yy = parts[2].slice(-2);
    const key = `${MONTH_NAMES[monthIdx]} ${yy}`;
    buckets[key] = Number(((buckets[key] ?? 0) + pt[2] * 0.1).toFixed(1));
  }
  const keys = Object.keys(buckets);
  return keys.length > 0 ? buckets : defaultReelProps.monthlyPnl;
}

function buildLiveSnapshotPayload(): ReelPayload {
  const raw = liveSnapshotRaw as unknown as Partial<ReelPayload> & {
    fetchedAt?: string;
    dailyGain?: unknown[];
  };
  const dailyGain: DailyGainPoint[] = Array.isArray(raw.dailyGain)
    ? (raw.dailyGain
        .filter((pt): pt is [string, number, number] => Array.isArray(pt) && pt.length >= 3)
        .slice(-30) as DailyGainPoint[])
    : defaultReelProps.dailyGain;

  const fetchedDate = typeof raw.fetchedAt === 'string' ? raw.fetchedAt.slice(0, 10) : defaultReelProps.asOfDate;

  return {
    ...defaultReelProps,
    fetchedAt: raw.fetchedAt ?? defaultReelProps.fetchedAt,
    asOfDate: fetchedDate,
    account: {
      ...defaultReelProps.account,
      ...(raw.account ?? {}),
    },
    openTrades: Array.isArray(raw.openTrades) ? raw.openTrades.slice(0, 5) : defaultReelProps.openTrades,
    history:
      Array.isArray(raw.history) && raw.history.length > 0
        ? [...raw.history.slice(0, 5)].reverse()
        : defaultReelProps.history,
    dailyGain: dailyGain.length >= 2 ? dailyGain : defaultReelProps.dailyGain,
    monthlyPnl: deriveMonthlyPnl(dailyGain),
    ohlc: defaultReelProps.ohlc,
  };
}

const EDU_PRESETS: Record<'risk' | 'pairs' | 'setup', EduPayload> = {
  risk: {
    eduType: 'risk',
    rule_num: '01',
    title: 'Lot Sizing By Balance',
    body: 'Pros risk a percentage of what is left, not what they started with. 0.01 lots per $333 of current balance, capped at 1% risk per trade with ATR sizing.',
    example_account: 1000,
    example_risk: 10,
    example_rr: '1% max risk, ATR-sized per trade',
    example_target: 25,
    tag: 'SIZING',
  },
  pairs: {
    eduType: 'pairs',
    pair: 'XAUUSD',
    full_name: 'Gold / US Dollar',
    best_session: 'NY Open 2130–0000 SGT',
    avg_spread: '0.2–0.5 pips (IC Raw)',
    volatility: 'High, $15–30 USD/session',
    my_edge:
      'Never trade the initial news spike. Wait for retail exhaustion, then enter the institutional continuation leg with ATR-capped risk.',
  },
  setup: {
    eduType: 'setup',
    pair: 'EURUSD',
    direction: 'LONG',
    setup_type: 'Trend Continuation: Liquidity Sweep + Reentry',
    timeframe: 'H4 Bias · H1 Structure · M15 Entry',
    rr: '1:2.5',
    steps: [
      ['H4 Bias Confirmed', 'Price holds above key EMA with clean higher highs and higher lows.'],
      ['Liquidity Sweep', 'Price dips under H1 swing low and snaps back inside within 1–2 candles.'],
      ['M15 Structure Break', 'Wait for M15 candle close above the last lower high — no guessing.'],
      ['ATR Risk Entry', 'Stop below sweep wick, max 1% risk, minimum 1:2.5 reward-to-risk.'],
    ],
  },
};

function buildScenario(id: ScenarioId, liveBase: ReelPayload): ReelPayload {
  switch (id) {
    case 'bull-week':
      return {
        ...liveBase,
        asOfDate: '2026-12-27',
        account: {
          ...liveBase.account,
          balance: 6420.5,
          equity: 6512.8,
          gain: 48.6,
          daily: 2.34,
          todayDaily: 2.34,
          monthly: 14.8,
          winRate: 84,
          profitFactor: 2.14,
          pips: 42180,
          drawdown: 11.4,
          trades: 1012,
        },
        weeklyGain: 4.82,
        recoveryDay: 0,
        openTrades: [
          {
            openTime: '12/27/2026 09:15',
            symbol: 'XAUUSD',
            action: 'Buy',
            sizing: { type: 'lots', value: '0.05' },
            openPrice: 3618.4,
            tp: 3632.0,
            sl: 3612.0,
            comment: 'London-NY',
            profit: 64.5,
            pips: 129,
            swap: 0,
          },
          {
            openTime: '12/27/2026 10:05',
            symbol: 'EURUSD',
            action: 'Buy',
            sizing: { type: 'lots', value: '0.10' },
            openPrice: 1.0842,
            tp: 1.0895,
            sl: 1.0818,
            comment: 'BOS Long',
            profit: 27.8,
            pips: 27.8,
            swap: 0,
          },
        ],
        dailyGain: [
          ['12/14/2026', 32.1, 48.0],
          ['12/15/2026', 34.0, 92.4],
          ['12/16/2026', 35.8, 86.1],
          ['12/17/2026', 35.1, -34.2],
          ['12/18/2026', 38.4, 152.0],
          ['12/21/2026', 40.9, 118.5],
          ['12/22/2026', 43.2, 112.0],
          ['12/23/2026', 45.7, 128.4],
          ['12/24/2026', 48.6, 146.2],
        ],
        monthlyPnl: {
          'Jul 26': 6.4,
          'Aug 26': 9.1,
          'Sep 26': -3.2,
          'Oct 26': 11.8,
          'Nov 26': 10.5,
          'Dec 26': 14.8,
        },
      };

    case 'xau-streak':
      return {
        ...liveBase,
        asOfDate: '2026-12-27',
        account: {
          ...liveBase.account,
          balance: 4850.0,
          equity: 4850.0,
          daily: 4.42,
          todayDaily: 4.42,
          winRate: 92,
          profitFactor: 2.45,
        },
        weeklyGain: 6.15,
        history: [
          {
            openTime: '12/24 21:35',
            closeTime: '12/24 21:52',
            symbol: 'XAUUSD',
            action: 'Buy',
            sizing: { type: 'lots', value: '0.03' },
            openPrice: 3618.2,
            closePrice: 3620.8,
            tp: 0,
            sl: 0,
            pips: 260,
            profit: 42.6,
            comment: 'NY-1',
            interest: 0,
            commission: -0.24,
          },
          {
            openTime: '12/24 22:02',
            closeTime: '12/24 22:18',
            symbol: 'XAUUSD',
            action: 'Buy',
            sizing: { type: 'lots', value: '0.03' },
            openPrice: 3620.1,
            closePrice: 3622.5,
            tp: 0,
            sl: 0,
            pips: 240,
            profit: 38.4,
            comment: 'NY-2',
            interest: 0,
            commission: -0.24,
          },
          {
            openTime: '12/24 22:25',
            closeTime: '12/24 22:40',
            symbol: 'XAUUSD',
            action: 'Buy',
            sizing: { type: 'lots', value: '0.03' },
            openPrice: 3622.0,
            closePrice: 3624.6,
            tp: 0,
            sl: 0,
            pips: 260,
            profit: 44.1,
            comment: 'NY-3',
            interest: 0,
            commission: -0.24,
          },
          {
            openTime: '12/24 22:48',
            closeTime: '12/24 23:05',
            symbol: 'XAUUSD',
            action: 'Buy',
            sizing: { type: 'lots', value: '0.04' },
            openPrice: 3623.9,
            closePrice: 3626.7,
            tp: 0,
            sl: 0,
            pips: 280,
            profit: 51.2,
            comment: 'NY-4',
            interest: 0,
            commission: -0.32,
          },
          {
            openTime: '12/24 23:12',
            closeTime: '12/24 23:28',
            symbol: 'XAUUSD',
            action: 'Buy',
            sizing: { type: 'lots', value: '0.03' },
            openPrice: 3625.8,
            closePrice: 3628.1,
            tp: 0,
            sl: 0,
            pips: 230,
            profit: 39.5,
            comment: 'NY-5',
            interest: 0,
            commission: -0.24,
          },
        ],
      };

    case 'drawdown-day':
      return {
        ...liveBase,
        asOfDate: '2026-12-27',
        account: {
          ...liveBase.account,
          balance: 1180.4,
          equity: 942.1,
          gain: -28.4,
          daily: -4.15,
          todayDaily: -4.15,
          monthly: -16.2,
          drawdown: 34.8,
          winRate: 78,
          profitFactor: 0.82,
        },
        weeklyGain: -5.4,
        recoveryDay: 14,
      };

    case 'live':
    default:
      return liveBase;
  }
}

function formatTimecode(frame: number, fps: number): string {
  const totalSec = Math.floor(frame / fps);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const remFrames = frame % fps;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}:${String(remFrames).padStart(2, '0')}`;
}

export const DirectorApp: React.FC = () => {
  const liveSnapshot = useMemo(() => buildLiveSnapshotPayload(), []);

  const [reelType, setReelType] = useState<ReelType>('daily');
  const [scenarioId, setScenarioId] = useState<ScenarioId>('live');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('cinematic');
  const [showSafeZone, setShowSafeZone] = useState<boolean>(false);
  const [eduMode, setEduMode] = useState<'risk' | 'pairs' | 'setup'>('risk');

  // Editable telemetry overrides
  const [balanceInput, setBalanceInput] = useState<number>(liveSnapshot.account.balance);
  const [dailyPctInput, setDailyPctInput] = useState<number>(
    liveSnapshot.account.todayDaily || liveSnapshot.account.daily
  );
  const [winRateInput, setWinRateInput] = useState<number>(liveSnapshot.account.winRate);
  const [pfInput, setPfInput] = useState<number>(liveSnapshot.account.profitFactor);
  const [recoveryDayInput, setRecoveryDayInput] = useState<number>(liveSnapshot.recoveryDay);

  // Playback state
  const playerRef = useRef<PlayerRef>(null);
  const viewportWrapRef = useRef<HTMLDivElement>(null);
  const [viewportSize, setViewportSize] = useState<{ width: number; height: number }>({
    width: 360,
    height: 640,
  });
  const [currentFrame, setCurrentFrame] = useState<number>(THUMB_HERO_FRAMES.daily);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [copiedKey, setCopiedKey] = useState<'cli' | 'gh' | null>(null);

  useEffect(() => {
    const el = viewportWrapRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      const availH = Math.max(320, rect.height - 24);
      const availW = Math.max(180, rect.width - 16);
      let h = availH;
      let w = (h * VIDEO_CONFIG.width) / VIDEO_CONFIG.height;
      if (w > availW) {
        w = availW;
        h = (w * VIDEO_CONFIG.height) / VIDEO_CONFIG.width;
      }
      setViewportSize({
        width: Math.max(180, Math.floor(w)),
        height: Math.max(320, Math.floor(h)),
      });
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const durationFrames = REEL_DURATIONS_FRAMES[reelType];
  const heroFrame = THUMB_HERO_FRAMES[reelType];
  const meta = REEL_METADATA[reelType];

  const applyScenario = useCallback(
    (id: ScenarioId) => {
      setScenarioId(id);
      const next = buildScenario(id, liveSnapshot);
      setBalanceInput(next.account.balance);
      setDailyPctInput(next.account.todayDaily || next.account.daily);
      setWinRateInput(next.account.winRate);
      setPfInput(next.account.profitFactor);
      setRecoveryDayInput(next.recoveryDay);
    },
    [liveSnapshot]
  );

  const handleSelectReel = useCallback((nextType: ReelType) => {
    setReelType(nextType);
    const nextHero = THUMB_HERO_FRAMES[nextType];
    setCurrentFrame(nextHero);
    setIsPlaying(false);
    setTimeout(() => {
      playerRef.current?.pause();
      playerRef.current?.seekTo(nextHero);
    }, 0);
  }, []);

  // Keep player listener synced with timeline & timecode
  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;

    const onFrame = (e: { detail: { frame: number } }) => {
      setCurrentFrame(e.detail.frame);
    };
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);

    player.addEventListener('frameupdate', onFrame);
    player.addEventListener('play', onPlay);
    player.addEventListener('pause', onPause);

    return () => {
      player.removeEventListener('frameupdate', onFrame);
      player.removeEventListener('play', onPlay);
      player.removeEventListener('pause', onPause);
    };
  }, [reelType]);

  const activeProps: ReelPayload = useMemo(() => {
    const base = buildScenario(scenarioId, liveSnapshot);
    return {
      ...base,
      reelType,
      cameraPreset,
      showSafeZone,
      recoveryDay: recoveryDayInput,
      edu: EDU_PRESETS[eduMode],
      account: {
        ...base.account,
        balance: Number.isFinite(balanceInput) ? balanceInput : base.account.balance,
        daily: Number.isFinite(dailyPctInput) ? dailyPctInput : base.account.daily,
        todayDaily: Number.isFinite(dailyPctInput) ? dailyPctInput : base.account.todayDaily,
        winRate: Number.isFinite(winRateInput) ? winRateInput : base.account.winRate,
        profitFactor: Number.isFinite(pfInput) ? pfInput : base.account.profitFactor,
      },
    };
  }, [
    scenarioId,
    liveSnapshot,
    reelType,
    cameraPreset,
    showSafeZone,
    recoveryDayInput,
    eduMode,
    balanceInput,
    dailyPctInput,
    winRateInput,
    pfInput,
  ]);

  const togglePlayback = () => {
    if (!playerRef.current) return;
    if (isPlaying) {
      playerRef.current.pause();
    } else {
      playerRef.current.play();
    }
  };

  const seekToFrame = (target: number) => {
    const clamped = Math.max(0, Math.min(durationFrames - 1, target));
    setCurrentFrame(clamped);
    playerRef.current?.seekTo(clamped);
  };

  const renderCliCmd = `node scripts/render-reel.mjs --type ${reelType} --out out/${reelType}-3d.mp4 --thumb out/${reelType}-thumb.jpg`;
  const ghDispatchCmd = `gh workflow run insta-reel.yml --field post_type=${reelType}`;

  const copyCommand = async (key: 'cli' | 'gh', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback for non-HTTPS contexts
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const ActiveComposition = REEL_COMPONENT_MAP[reelType];

  return (
    <div className="console-shell">
      {/* Top Broadcast Tally Bar */}
      <header className="tally-bar">
        <div className="tally-brand">
          <span className="tally-mark">VL</span>
          <span className="tally-title">{BRAND.name} — 3D Broadcast Director</span>
          <span className="tally-subtitle">Sovereign Trading Vault · Singapore</span>
        </div>

        <div className="tally-meta">
          <div className="tally-metric">
            <span className="tally-metric-label">Audit</span>
            <span className="tally-metric-value tabular">{BRAND.myfxbookLabel}</span>
          </div>
          <div className="tally-metric">
            <span className="tally-metric-label">Broker</span>
            <span className="tally-metric-value tabular">{BRAND.brokerIb}</span>
          </div>
          <div className="tally-metric">
            <span className="tally-metric-label">Raster</span>
            <span className="tally-metric-value tabular">1080×1920 @ 30fps</span>
          </div>
          <span className="tally-pill">
            <span className="tally-dot" />
            WEBGL 3D LIVE
          </span>
        </div>
      </header>

      {/* 3-Column Broadcast Desk */}
      <main className="desk-grid">
        {/* LEFT DECK: 11-Reel Composition Bank */}
        <aside className="deck-bank" aria-label="Reel compositions">
          <div className="bay-header">
            <span className="bay-title">Composition Bank</span>
            <span className="bay-count tabular">11 Reels + 11 Stills</span>
          </div>

          <div className="reel-list">
            {REEL_TYPES.map((type) => {
              const info = REEL_METADATA[type];
              const durSec = (REEL_DURATIONS_FRAMES[type] / VIDEO_CONFIG.fps).toFixed(1);
              return (
                <button
                  key={type}
                  type="button"
                  className="reel-row"
                  data-active={reelType === type}
                  onClick={() => handleSelectReel(type)}
                >
                  <span className="reel-row-name">{info.label}</span>
                  <span className="reel-row-dur tabular">{durSec}s</span>
                  <span className="reel-row-desc">{info.summary}</span>
                </button>
              );
            })}
          </div>

          <div className="bank-footer">
            <span className="bank-footer-strong">Safe-zone verified (9:16)</span>
            <span>Top 220px / Bottom 380px / Right 160px rails protected.</span>
          </div>
        </aside>

        {/* CENTER VIEWPORT: Calibrated 9:16 Live Remotion 3D Player */}
        <section className="monitor-stage" aria-label="3D Reel monitor">
          <div className="monitor-toolbar">
            <div className="monitor-id">
              <span className="monitor-comp-id">Reel-{reelType}</span>
              <span className="monitor-comp-sub">
                Still hero: frame {heroFrame} ({(heroFrame / 30).toFixed(1)}s)
              </span>
            </div>

            <div className="monitor-toggles">
              <button
                type="button"
                className="tool-btn tool-btn-gold"
                data-active={currentFrame === heroFrame}
                onClick={() => {
                  playerRef.current?.pause();
                  seekToFrame(heroFrame);
                }}
              >
                Jump to Hero Still
              </button>
              <button
                type="button"
                className="tool-btn"
                data-active={showSafeZone}
                onClick={() => setShowSafeZone((v) => !v)}
              >
                {showSafeZone ? 'Hide IG Safe Zone' : 'Toggle IG Safe Zone'}
              </button>
            </div>
          </div>

          <div className="viewport-frame-wrap" ref={viewportWrapRef}>
            <div
              className="viewport-bezel"
              style={{
                width: viewportSize.width,
                height: viewportSize.height,
              }}
            >
              <span className="viewport-corner tl" />
              <span className="viewport-corner tr" />
              <span className="viewport-corner bl" />
              <span className="viewport-corner br" />

              <Player
                key={reelType}
                ref={playerRef}
                component={ActiveComposition}
                inputProps={activeProps}
                durationInFrames={durationFrames}
                compositionWidth={VIDEO_CONFIG.width}
                compositionHeight={VIDEO_CONFIG.height}
                fps={VIDEO_CONFIG.fps}
                initialFrame={heroFrame}
                loop
                style={{
                  width: viewportSize.width,
                  height: viewportSize.height,
                }}
              />
            </div>
          </div>

          {/* Act Timeline & Deterministic Transport Strip */}
          <div className="transport-deck">
            <div className="act-strip" role="group" aria-label="Reel act markers">
              {meta.acts.map((act, idx) => {
                const widthPct = ((act.endFrame - act.startFrame) / durationFrames) * 100;
                const isCurrent =
                  currentFrame >= act.startFrame && currentFrame < act.endFrame;
                return (
                  <button
                    key={act.label}
                    type="button"
                    className="act-segment"
                    data-current={isCurrent}
                    style={{ width: `${widthPct}%` }}
                    onClick={() => seekToFrame(act.startFrame + 18)}
                    title={`Jump to Act ${idx + 1}: ${act.label}`}
                  >
                    <span className="act-segment-label">
                      {idx + 1}. {act.label}
                    </span>
                    <span className="act-segment-time tabular">
                      {(act.startFrame / 30).toFixed(1)}s
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="transport-controls">
              <button type="button" className="tool-btn" onClick={togglePlayback}>
                {isPlaying ? 'Pause' : 'Play'}
              </button>
              <input
                type="range"
                className="scrubber"
                min={0}
                max={durationFrames - 1}
                value={currentFrame}
                onChange={(e) => seekToFrame(Number(e.target.value))}
                aria-label="Timeline frame scrubber"
              />
              <span className="timecode tabular">
                {formatTimecode(currentFrame, VIDEO_CONFIG.fps)} /{' '}
                {formatTimecode(durationFrames, VIDEO_CONFIG.fps)}
              </span>
            </div>
          </div>
        </section>

        {/* RIGHT INSPECTOR: Scenarios, Camera Rig, Live Telemetry Patchbay, Render Dispatch */}
        <aside className="inspector-deck" aria-label="Director inspector">
          {/* Scenario Switcher */}
          <div className="inspector-section">
            <div className="section-head">
              <span className="section-title">Telemetry Scenario</span>
              <span className="section-hint">Instant live re-render</span>
            </div>
            <div className="scenario-grid">
              {[
                { id: 'live' as const, name: 'Live Snapshot', tag: `Myfxbook ${liveSnapshot.asOfDate}` },
                { id: 'bull-week' as const, name: 'Green Bull Week', tag: '+4.82% · PF 2.14' },
                { id: 'xau-streak' as const, name: 'XAUUSD 5-Win Streak', tag: '5W/0L · +$214.52' },
                { id: 'drawdown-day' as const, name: 'Drawdown Honesty', tag: '−28.4% · Disclosure' },
              ].map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  className="scenario-btn"
                  data-active={scenarioId === sc.id}
                  onClick={() => applyScenario(sc.id)}
                >
                  <span className="scenario-name">{sc.name}</span>
                  <span className="scenario-tag tabular">{sc.tag}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 3D Camera Rig Preset */}
          <div className="inspector-section">
            <div className="section-head">
              <span className="section-title">3D Camera Rig</span>
              <span className="section-hint">Deterministic framing</span>
            </div>
            <div className="segmented" role="group" aria-label="Camera preset">
              {(['cinematic', 'hero', 'desk'] as const).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className="segmented-btn"
                  data-active={cameraPreset === preset}
                  onClick={() => setCameraPreset(preset)}
                >
                  {preset === 'cinematic' ? 'Cinematic' : preset === 'hero' ? 'Hero Dolly' : 'Desk 3/4'}
                </button>
              ))}
            </div>
          </div>

          {/* Edu Payload Switcher (shown prominently when Edu reel is selected) */}
          {reelType === 'edu' && (
            <div className="inspector-section">
              <div className="section-head">
                <span className="section-title">Education Module</span>
                <span className="section-hint">14-slot rotation payloads</span>
              </div>
              <div className="segmented" role="group" aria-label="Education payload type">
                {(['risk', 'pairs', 'setup'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    className="segmented-btn"
                    data-active={eduMode === mode}
                    onClick={() => setEduMode(mode)}
                  >
                    {mode === 'risk' ? 'Risk Rule' : mode === 'pairs' ? 'Pair Spotlight' : 'Trade Setup'}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Live Telemetry Patchbay */}
          <div className="inspector-section">
            <div className="section-head">
              <span className="section-title">Live Telemetry Patchbay</span>
              <span className="section-hint">Updates 3D scene live</span>
            </div>
            <div className="field-grid">
              <div className="field">
                <label htmlFor="field-balance">Balance (USD)</label>
                <input
                  id="field-balance"
                  type="number"
                  step="10"
                  value={balanceInput}
                  onChange={(e) => setBalanceInput(parseFloat(e.target.value) || 0)}
                />
              </div>
              <div className="field">
                <label htmlFor="field-daily">Daily %</label>
                <input
                  id="field-daily"
                  type="number"
                  step="0.1"
                  value={dailyPctInput}
                  onChange={(e) => setDailyPctInput(parseFloat(e.target.value) || 0)}
                />
              </div>
              <div className="field">
                <label htmlFor="field-wr">Win Rate (%)</label>
                <input
                  id="field-wr"
                  type="number"
                  min={0}
                  max={100}
                  step="1"
                  value={winRateInput}
                  onChange={(e) => setWinRateInput(parseFloat(e.target.value) || 0)}
                />
              </div>
              <div className="field">
                <label htmlFor="field-pf">Profit Factor</label>
                <input
                  id="field-pf"
                  type="number"
                  step="0.05"
                  value={pfInput}
                  onChange={(e) => setPfInput(parseFloat(e.target.value) || 0)}
                />
              </div>
              <div className="field field-full">
                <label htmlFor="field-recovery">
                  <span>Rebuild Day (0 = off)</span>
                  <span className="tabular">Day {recoveryDayInput}</span>
                </label>
                <input
                  id="field-recovery"
                  type="number"
                  min={0}
                  max={365}
                  value={recoveryDayInput}
                  onChange={(e) => setRecoveryDayInput(Math.max(0, parseInt(e.target.value, 10) || 0))}
                />
              </div>
            </div>
          </div>

          {/* Render CLI & GitHub Actions Dispatch */}
          <div className="inspector-section">
            <div className="section-head">
              <span className="section-title">Render & Dispatch</span>
              <span className="section-hint">Local CLI / GitHub CI</span>
            </div>

            <div className="cmd-block">{renderCliCmd}</div>
            <div className="cmd-block">{ghDispatchCmd}</div>

            <div className="cmd-actions">
              <button
                type="button"
                className="action-btn action-btn-primary"
                onClick={() => copyCommand('cli', renderCliCmd)}
              >
                {copiedKey === 'cli' ? 'Copied CLI' : 'Copy CLI command'}
              </button>
              <button
                type="button"
                className="action-btn"
                onClick={() => copyCommand('gh', ghDispatchCmd)}
              >
                {copiedKey === 'gh' ? 'Copied dispatch' : 'Copy GH dispatch'}
              </button>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
};
