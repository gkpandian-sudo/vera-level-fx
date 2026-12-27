import React, { useMemo } from 'react';
import * as THREE from 'three';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { COLORS, SPRING_CONFIGS } from '../../theme/tokens';
import type { OhlcCandle, TradeHistoryItem } from '../../types/reelProps';

export interface TradeMarker3D {
  /** Zero-based candle index where the marker anchors. */
  candleIndex: number;
  /** Marker semantic type: jade upward pyramid for buy, crimson downward for sell, gold octahedron for exit. */
  type: 'buy' | 'sell' | 'exit';
  /** Price level in OHLC units (mapped onto stage Y). */
  price: number;
  /** Optional trade label for debugging/keying. */
  label?: string;
}

export interface CandlestickStage3DProps {
  /** OHLC candlestick bars to sculpt in 3D space. */
  candles: OhlcCandle[];
  /** Optional recent trade history items (auto-anchored as BUY jade pyramids & EXIT gold octahedrons). */
  trades?: TradeHistoryItem[];
  /** Optional explicit trade markers overriding automatic trade anchoring. */
  markers?: TradeMarker3D[];
  /** World-space position [x, y, z]. */
  position?: [number, number, number];
  /** Horizontal stage width in Three.js units (default 5.2). */
  width?: number;
  /** Vertical price range span in Three.js units (default 2.4). */
  height?: number;
  /** Frame when progressive candle reveal starts (default 0). */
  startFrame?: number;
  /** Total frames across which all candles stagger in (default 60). */
  revealDurationFrames?: number;
  /** Show architectural dark-glass plinth & price rail grid (default true). */
  showPlinth?: boolean;
}

const FALLBACK_CANDLES: OhlcCandle[] = [
  { time: '01', open: 3618.0, high: 3620.5, low: 3617.2, close: 3619.8 },
  { time: '02', open: 3619.8, high: 3621.8, low: 3619.1, close: 3621.2 },
  { time: '03', open: 3621.2, high: 3622.1, low: 3620.0, close: 3620.4 },
  { time: '04', open: 3620.4, high: 3622.9, low: 3620.1, close: 3622.5 },
  { time: '05', open: 3622.5, high: 3624.2, low: 3621.8, close: 3623.7 },
  { time: '06', open: 3623.7, high: 3624.6, low: 3622.6, close: 3622.9 },
  { time: '07', open: 3622.9, high: 3624.8, low: 3622.5, close: 3624.4 },
  { time: '08', open: 3624.4, high: 3625.4, low: 3623.8, close: 3625.1 },
];

function deriveMarkersFromTrades(
  candles: OhlcCandle[],
  trades: TradeHistoryItem[]
): TradeMarker3D[] {
  if (!trades || trades.length === 0 || candles.length === 0) return [];
  const slice = trades.slice(0, 5);
  const count = candles.length;
  const markers: TradeMarker3D[] = [];

  // Spread up to 5 trade entry/exit pairs cleanly across the latter 75% of candles
  const startIdx = Math.max(0, Math.floor(count * 0.15));
  const span = Math.max(1, count - 2 - startIdx);

  slice.forEach((tr, idx) => {
    const u = slice.length > 1 ? idx / (slice.length - 1) : 0.5;
    const entryIdx = Math.min(
      count - 2,
      Math.max(0, Math.round(startIdx + u * (span - 1)))
    );
    const exitIdx = Math.min(count - 1, entryIdx + 1);
    const candleEntry = candles[entryIdx];
    const candleExit = candles[exitIdx];

    const isSell = tr.action.toLowerCase().includes('sell');
    const entryPrice =
      tr.openPrice > 0 ? tr.openPrice : candleEntry.low;
    const exitPrice =
      tr.closePrice > 0 ? tr.closePrice : candleExit.high;

    markers.push({
      candleIndex: entryIdx,
      type: isSell ? 'sell' : 'buy',
      price: entryPrice,
      label: `entry-${idx}`,
    });
    markers.push({
      candleIndex: exitIdx,
      type: 'exit',
      price: exitPrice,
      label: `exit-${idx}`,
    });
  });

  return markers;
}

/**
 * 3D Extruded OHLC Candlestick Sculpture Stage.
 * Renders glossy machined 3D candle monoliths + metallic cylindrical wicks +
 * floating 3D BUY jade pyramids and EXIT bullion-gold octahedrons progressively across the timeline.
 */
export const CandlestickStage3D: React.FC<CandlestickStage3DProps> = ({
  candles,
  trades = [],
  markers,
  position = [0, -0.1, 0],
  width = 3.9,
  height = 2.25,
  startFrame = 0,
  revealDurationFrames = 64,
  showPlinth = true,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const activeCandles =
    candles && candles.length > 0 ? candles.slice(-24) : FALLBACK_CANDLES;

  const resolvedMarkers = useMemo(() => {
    if (markers && markers.length > 0) return markers;
    return deriveMarkersFromTrades(activeCandles, trades);
  }, [activeCandles, trades, markers]);

  const { minPrice, maxPrice } = useMemo(() => {
    let minP = Infinity;
    let maxP = -Infinity;
    for (const c of activeCandles) {
      if (c.low < minP) minP = c.low;
      if (c.high > maxP) maxP = c.high;
    }
    if (!Number.isFinite(minP) || !Number.isFinite(maxP)) {
      return { minPrice: 0, maxPrice: 1 };
    }
    const pad = Math.max((maxP - minP) * 0.12, 1e-4);
    return { minPrice: minP - pad, maxPrice: maxP + pad };
  }, [activeCandles]);

  const priceToY = (price: number): number => {
    const clamped = Math.max(minPrice, Math.min(maxPrice, price));
    const norm = (clamped - minPrice) / Math.max(maxPrice - minPrice, 1e-5);
    return (norm - 0.5) * height;
  };

  const count = activeCandles.length;
  const stepX = count > 1 ? width / (count - 1) : 0;
  const bodyWidth = Math.min(0.24, Math.max(0.08, stepX * 0.56));
  const bodyDepth = bodyWidth * 0.92;
  const plinthY = -height / 2 - 0.24;

  const t = frame / Math.max(1, fps);
  const plinthEnter = spring({
    frame: Math.max(0, frame - startFrame),
    fps,
    config: SPRING_CONFIGS.monolith,
  });

  // Precompute optional dashed gold trajectory lines connecting consecutive entry->exit markers
  const connectorGeometry = useMemo(() => {
    const pts: number[] = [];
    for (let i = 0; i < resolvedMarkers.length - 1; i += 2) {
      const m1 = resolvedMarkers[i];
      const m2 = resolvedMarkers[i + 1];
      if (!m1 || !m2) continue;
      const x1 = count > 1 ? (m1.candleIndex / (count - 1) - 0.5) * width : 0;
      const x2 = count > 1 ? (m2.candleIndex / (count - 1) - 0.5) * width : 0;
      const y1 = priceToY(m1.price);
      const y2 = priceToY(m2.price);
      pts.push(x1, y1, 0.34, x2, y2, 0.34);
    }
    const geo = new THREE.BufferGeometry();
    if (pts.length > 0) {
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    }
    return geo;
  }, [resolvedMarkers, count, width, minPrice, maxPrice, height]);

  return (
    <group position={position}>
      {/* Extruded 3D OHLC Candles */}
      {activeCandles.map((candle, idx) => {
        const u = count > 1 ? idx / (count - 1) : 0.5;
        const x = (u - 0.5) * width;
        const zArc = Math.sin(u * Math.PI) * 0.26;

        const staggerDelay =
          startFrame + (u * revealDurationFrames * 0.85);
        const rise = spring({
          frame: Math.max(0, frame - staggerDelay),
          fps,
          config: SPRING_CONFIGS.snappy,
        });

        const isBull = candle.close >= candle.open;
        const yOpen = priceToY(candle.open);
        const yClose = priceToY(candle.close);
        const yHigh = priceToY(candle.high);
        const yLow = priceToY(candle.low);

        const bodyHeight = Math.max(0.055, Math.abs(yClose - yOpen));
        const bodyCenterY = (yOpen + yClose) / 2;
        const wickHeight = Math.max(0.08, yHigh - yLow);
        const wickCenterY = (yHigh + yLow) / 2;

        const bodyColor = isBull ? COLORS.verifiedJade : COLORS.drawdownCrimson;
        const rimColor = isBull ? COLORS.jadeBright : COLORS.crimsonDeep;

        return (
          <group
            key={`${candle.time}-${idx}`}
            position={[x, 0, zArc]}
            scale={[1, Math.max(0.001, rise), 1]}
          >
            {/* Cylindrical machined titanium/gold wick */}
            <mesh position={[0, wickCenterY, 0]}>
              <cylinderGeometry args={[0.014, 0.014, wickHeight, 10]} />
              <meshStandardMaterial
                color={COLORS.brushedTitanium}
                metalness={0.92}
                roughness={0.18}
                emissive={bodyColor}
                emissiveIntensity={0.22}
              />
            </mesh>

            {/* Extruded 3D glossy glass/metal candle body */}
            <mesh position={[0, bodyCenterY, 0]}>
              <boxGeometry args={[bodyWidth, bodyHeight, bodyDepth]} />
              <meshPhysicalMaterial
                color={bodyColor}
                emissive={bodyColor}
                emissiveIntensity={0.48}
                metalness={0.28}
                roughness={0.16}
                clearcoat={1.0}
                clearcoatRoughness={0.08}
                transparent
                opacity={0.92}
              />
            </mesh>

            {/* Specular top/bottom metallic rim cap on body */}
            <mesh position={[0, bodyCenterY + bodyHeight / 2 + 0.006, 0]}>
              <boxGeometry args={[bodyWidth * 1.04, 0.012, bodyDepth * 1.04]} />
              <meshStandardMaterial
                color={rimColor}
                emissive={rimColor}
                emissiveIntensity={0.85}
                metalness={0.85}
                roughness={0.15}
              />
            </mesh>
          </group>
        );
      })}

      {/* Floating 3D BUY Jade Pyramids & EXIT Bullion Gold Octahedrons */}
      {resolvedMarkers.map((marker, mIdx) => {
        const idx = Math.max(0, Math.min(count - 1, marker.candleIndex));
        const u = count > 1 ? idx / (count - 1) : 0.5;
        const x = (u - 0.5) * width;
        const zArc = Math.sin(u * Math.PI) * 0.26 + 0.34;
        const candle = activeCandles[idx];

        const markerDelay =
          startFrame + u * revealDurationFrames * 0.85 + 10;
        const pop = spring({
          frame: Math.max(0, frame - markerDelay),
          fps,
          config: SPRING_CONFIGS.snappy,
        });

        const bob = Math.sin(t * 2.6 + mIdx * 1.1) * 0.045;
        const spinY = t * 1.35 + mIdx * 0.8;

        if (marker.type === 'exit') {
          const y = Math.min(
            height / 2 + 0.28,
            Math.max(priceToY(marker.price), priceToY(candle.high) + 0.22)
          );
          return (
            <group
              key={marker.label ?? `exit-${mIdx}`}
              position={[x, y + bob, zArc]}
              scale={pop}
            >
              {/* Bullion Gold EXIT Octahedron */}
              <mesh rotation={[0.2, spinY, 0.15]}>
                <octahedronGeometry args={[0.12, 0]} />
                <meshPhysicalMaterial
                  color={COLORS.bullionGold}
                  emissive={COLORS.bullionGold}
                  emissiveIntensity={0.95}
                  metalness={0.92}
                  roughness={0.12}
                  clearcoat={1}
                />
              </mesh>
              {/* Precision halo collar */}
              <mesh rotation={[Math.PI / 2, 0, spinY * 0.5]}>
                <torusGeometry args={[0.18, 0.01, 8, 32]} />
                <meshStandardMaterial
                  color={COLORS.goldBright}
                  emissive={COLORS.bullionGold}
                  emissiveIntensity={0.8}
                  metalness={0.9}
                  roughness={0.2}
                />
              </mesh>
            </group>
          );
        }

        const isSell = marker.type === 'sell';
        const y = isSell
          ? priceToY(candle.high) + 0.22
          : Math.max(
              -height / 2 - 0.14,
              Math.min(priceToY(marker.price), priceToY(candle.low) - 0.2)
            );
        const accent = isSell ? COLORS.drawdownCrimson : COLORS.verifiedJade;

        return (
          <group
            key={marker.label ?? `entry-${mIdx}`}
            position={[x, y + bob, zArc]}
            scale={pop}
          >
            {/* 4-sided 3D Pyramid (ConeGeometry with radialSegments=4) */}
            <mesh rotation={[isSell ? Math.PI : 0, spinY, 0]}>
              <coneGeometry args={[0.11, 0.2, 4]} />
              <meshPhysicalMaterial
                color={accent}
                emissive={accent}
                emissiveIntensity={0.95}
                metalness={0.5}
                roughness={0.16}
                clearcoat={1}
              />
            </mesh>
          </group>
        );
      })}

      {/* Subtle gold execution link segments between entry & exit markers */}
      {resolvedMarkers.length >= 2 && (
        <lineSegments geometry={connectorGeometry}>
          <lineBasicMaterial
            color={COLORS.bullionGold}
            transparent
            opacity={0.45}
          />
        </lineSegments>
      )}

      {/* Sleek translucent architectural chart datum rail & price grid */}
      {showPlinth && (
        <group scale={[plinthEnter, 1, 1]}>
          <mesh position={[0, plinthY, 0.08]}>
            <boxGeometry args={[width + 0.18, 0.042, 0.66]} />
            <meshPhysicalMaterial
              color="#0F2A50"
              emissive="#091C38"
              emissiveIntensity={0.45}
              metalness={0.62}
              roughness={0.18}
              clearcoat={0.9}
              transparent
              opacity={0.56}
            />
          </mesh>
          <mesh position={[0, plinthY + 0.024, 0.41]}>
            <boxGeometry args={[width + 0.18, 0.014, 0.018]} />
            <meshStandardMaterial
              color={COLORS.bullionGold}
              emissive={COLORS.bullionGold}
              emissiveIntensity={0.75}
              metalness={0.9}
              roughness={0.15}
            />
          </mesh>

          {/* Horizontal architectural price grid hairlines behind candles */}
          {[-0.5, -0.16, 0.16, 0.5].map((lvl, i) => (
            <mesh key={i} position={[0, lvl * height, -0.32]}>
              <boxGeometry args={[width + 0.14, 0.008, 0.008]} />
              <meshBasicMaterial
                color={COLORS.brushedTitanium}
                transparent
                opacity={i === 1 || i === 2 ? 0.22 : 0.13}
              />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
};
