import React, { useMemo } from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import {
  BRAND,
  COLORS,
  SAFE_ZONE,
  SENTIMENT_PALETTE,
  TYPOGRAPHY,
  loadStudioFonts,
  rgba,
  sentimentFromValue,
  type Sentiment,
} from '../../theme/tokens';
import type {
  AccountData,
  OpenTrade,
  TradeHistoryItem,
} from '../../types/reelProps';

export interface TickerItem {
  symbol: string;
  metric: string;
  sentiment: Sentiment;
}

export interface LiveTicker3DProps {
  /** Optional explicit ticker items; if omitted, built live from openTrades, history, and account. */
  items?: TickerItem[];
  /** Live open positions from vera-snapshot.json. */
  openTrades?: OpenTrade[];
  /** Recent closed trades from vera-snapshot.json. */
  history?: TradeHistoryItem[];
  /** Live Myfxbook account telemetry. */
  account?: AccountData;
  /** Pixels from bottom edge (default 408 — strictly above IG bottom 380px safe zone and BrandChrome disclaimer). */
  bottom?: number;
  /** Horizontal scroll velocity in pixels per frame at 30fps (default 2.4). */
  speed?: number;
  /** Optional inline container overrides. */
  style?: React.CSSProperties;
}

function formatUsdSigned(val: number): string {
  const sign = val > 0 ? '+' : val < 0 ? '−' : '';
  return `${sign}$${Math.abs(val).toFixed(2)}`;
}

function buildDefaultItems(
  openTrades?: OpenTrade[],
  history?: TradeHistoryItem[],
  account?: AccountData
): TickerItem[] {
  const list: TickerItem[] = [];

  if (history && history.length > 0) {
    history.slice(0, 4).forEach((tr) => {
      list.push({
        symbol: `${tr.symbol} ${tr.action}`,
        metric: formatUsdSigned(tr.profit),
        sentiment: sentimentFromValue(tr.profit),
      });
    });
  }

  if (openTrades && openTrades.length > 0) {
    // Deduplicate symbol summary if many grid entries share one pair
    const grouped = new Map<string, { profit: number; count: number; action: string }>();
    openTrades.forEach((tr) => {
      const prev = grouped.get(tr.symbol);
      if (prev) {
        prev.profit += tr.profit;
        prev.count += 1;
      } else {
        grouped.set(tr.symbol, {
          profit: tr.profit,
          count: 1,
          action: tr.action,
        });
      }
    });

    grouped.forEach((info, sym) => {
      list.push({
        symbol: info.count > 1 ? `${sym} ×${info.count}` : `${sym} ${info.action}`,
        metric: formatUsdSigned(info.profit),
        sentiment: sentimentFromValue(info.profit),
      });
    });
  }

  if (account) {
    list.push({
      symbol: 'Balance',
      metric: `$${account.balance.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`,
      sentiment: 'neutral',
    });
    if (account.winRate > 0) {
      list.push({
        symbol: 'Win rate',
        metric: `${account.winRate.toFixed(0)}%`,
        sentiment: account.winRate >= 50 ? 'positive' : 'negative',
      });
    }
    list.push({
      symbol: 'Profit factor',
      metric: account.profitFactor.toFixed(2),
      sentiment: account.profitFactor >= 1 ? 'positive' : 'neutral',
    });
    list.push({
      symbol: 'Verified',
      metric: BRAND.myfxbookLabel,
      sentiment: 'positive',
    });
  }

  if (list.length === 0) {
    return [
      { symbol: 'XAUUSD', metric: 'Live Feed', sentiment: 'neutral' },
      { symbol: 'AUDCAD', metric: 'Active Grid', sentiment: 'neutral' },
      { symbol: 'Verified', metric: BRAND.myfxbookLabel, sentiment: 'positive' },
      { symbol: 'Broker', metric: BRAND.brokerName, sentiment: 'neutral' },
    ];
  }

  return list;
}

/**
 * Architectural Live-Pair Telemetry Ribbon.
 * Positioned strictly ABOVE Instagram's 380px bottom safe zone and inside x ∈ [64, 920]
 * so live telemetry is never covered by the bottom caption bar or right action rail.
 */
export const LiveTicker3D: React.FC<LiveTicker3DProps> = ({
  items,
  openTrades,
  history,
  account,
  bottom = 408,
  speed = 2.4,
  style,
}) => {
  const fonts = loadStudioFonts();
  const frame = useCurrentFrame();

  const resolvedItems = useMemo(
    () =>
      items && items.length > 0
        ? items
        : buildDefaultItems(openTrades, history, account),
    [items, openTrades, history, account]
  );

  // Estimate deterministic loop width per pass for seamless infinite marquee
  const approxPassWidth = useMemo(() => {
    return resolvedItems.reduce((acc, item) => {
      const charCount = item.symbol.length + item.metric.length;
      return acc + charCount * 11 + 68;
    }, 0);
  }, [resolvedItems]);

  const loopSpan = Math.max(420, approxPassWidth);
  const scrollX = (frame * speed) % loopSpan;

  const enterOpacity = interpolate(frame, [0, 14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Duplicate track 3x so wide screens never reveal an empty gap during scroll
  const trackItems = useMemo(
    () => [...resolvedItems, ...resolvedItems, ...resolvedItems],
    [resolvedItems]
  );

  return (
    <div
      style={{
        position: 'absolute',
        left: SAFE_ZONE.left,
        right: SAFE_ZONE.right,
        bottom: Math.max(SAFE_ZONE.tickerBottom, bottom),
        height: 46,
        zIndex: 38,
        opacity: enterOpacity,
        display: 'flex',
        alignItems: 'center',
        borderRadius: 10,
        backgroundColor: rgba('obsidianVault', 0.72),
        border: `1px solid ${rgba('brushedTitanium', 0.14)}`,
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
        overflow: 'hidden',
        boxShadow: `inset 0 1px 0 ${rgba('brushedTitanium', 0.12)}`,
        ...style,
      }}
    >
      {/* Left stationary institutional live marker */}
      <div
        style={{
          flexShrink: 0,
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '0 14px',
          backgroundColor: rgba('sovereignNavy', 0.92),
          borderRight: `1px solid ${rgba('bullionGold', 0.35)}`,
          zIndex: 2,
        }}
      >
        <span
          style={{
            width: 7,
            height: 7,
            borderRadius: '50%',
            backgroundColor: COLORS.verifiedJade,
          }}
        />
        <span
          style={{
            fontFamily: fonts.mono,
            fontSize: 14,
            fontWeight: 600,
            color: COLORS.bullionGold,
            letterSpacing: '0.04em',
          }}
        >
          Tape
        </span>
      </div>

      {/* Masked scrolling telemetry track */}
      <div
        style={{
          position: 'relative',
          flex: 1,
          height: '100%',
          overflow: 'hidden',
          maskImage:
            'linear-gradient(90deg, transparent 0%, black 6%, black 92%, transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(90deg, transparent 0%, black 6%, black 92%, transparent 100%)',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            height: '100%',
            whiteSpace: 'nowrap',
            transform: `translate3d(${-scrollX.toFixed(2)}px, 0, 0)`,
            willChange: 'transform',
          }}
        >
          {trackItems.map((item, idx) => {
            const palette = SENTIMENT_PALETTE[item.sentiment];
            return (
              <div
                key={`${item.symbol}-${idx}`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '0 18px',
                  borderRight: `1px solid ${rgba('brushedTitanium', 0.1)}`,
                  height: 22,
                }}
              >
                <span
                  style={{
                    fontFamily: fonts.body,
                    fontSize: 15,
                    fontWeight: 600,
                    color: COLORS.mutedSlate,
                  }}
                >
                  {item.symbol}
                </span>
                <span
                  style={{
                    fontFamily: fonts.mono,
                    fontSize: 16,
                    fontWeight: 700,
                    color:
                      item.sentiment === 'neutral'
                        ? COLORS.brushedTitanium
                        : palette.hex,
                    ...TYPOGRAPHY.tabularStyle,
                  }}
                >
                  {item.metric}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
