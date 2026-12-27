import React, { useMemo } from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { COLORS, SPRING_CONFIGS } from '../../theme/tokens';
import {
  toMonthlyEntries,
  type MonthlyPnlEntry,
} from '../../types/reelProps';

export interface MonthlyBars3DProps {
  /** Pre-normalized monthly P&L entries (up to 6 bars rendered). */
  entries?: MonthlyPnlEntry[];
  /** Raw Record<monthLabel, gainPct> alternative from ReelPayload.monthlyPnl. */
  monthlyPnl?: Record<string, number>;
  /** World-space position [x, y, z]. */
  position?: [number, number, number];
  /** Horizontal span of the 6-bar monolith plinth (default 4.6). */
  width?: number;
  /** Maximum positive/negative bar height in Three.js units (default 2.1). */
  maxBarHeight?: number;
  /** Frame when staggered bar rise begins (default 0). */
  startFrame?: number;
  /** Frames between each successive month bar entrance (default 6). */
  staggerFrames?: number;
}

const FALLBACK_ENTRIES: MonthlyPnlEntry[] = [
  { month: 'Jul 26', gainPct: 14.2 },
  { month: 'Aug 26', gainPct: -18.5 },
  { month: 'Sep 26', gainPct: -42.1 },
  { month: 'Oct 26', gainPct: 9.4 },
  { month: 'Nov 26', gainPct: 133.3 },
  { month: 'Dec 26', gainPct: 32.7 },
];

/**
 * 3D Extruded Glass & Metal Monthly P&L Bar Monoliths.
 * Renders up to 6 months rising from an architectural studio plinth with Verified Jade
 * (positive) and Drawdown Crimson (negative) volumetric glass columns and specular metallic top caps.
 */
export const MonthlyBars3D: React.FC<MonthlyBars3DProps> = ({
  entries,
  monthlyPnl,
  position = [0, -0.25, 0],
  width = 3.6,
  maxBarHeight = 2.05,
  startFrame = 0,
  staggerFrames = 6,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const bars = useMemo<MonthlyPnlEntry[]>(() => {
    if (entries && entries.length > 0) return entries.slice(-6);
    if (monthlyPnl && Object.keys(monthlyPnl).length > 0) {
      return toMonthlyEntries(monthlyPnl, 6);
    }
    return FALLBACK_ENTRIES;
  }, [entries, monthlyPnl]);

  const maxAbs = useMemo(() => {
    const peak = Math.max(...bars.map((b) => Math.abs(b.gainPct)), 1);
    return peak;
  }, [bars]);

  const hasNegatives = bars.some((b) => b.gainPct < 0);
  const hasPositives = bars.some((b) => b.gainPct > 0);
  const isMixedPolarity = hasNegatives && hasPositives;

  // When mixed polarity, zero rail sits cleanly centered so positive columns
  // tower upward while negative columns stay well above the bottom safe-zone disclaimer.
  const zeroY = isMixedPolarity ? 0.02 : -maxBarHeight * 0.42;
  const maxPosH = isMixedPolarity ? maxBarHeight * 0.72 : maxBarHeight;
  const maxNegH = isMixedPolarity ? maxBarHeight * 0.48 : maxBarHeight;

  const count = bars.length;
  const slotWidth = count > 0 ? width / count : width;
  const barWidth = Math.min(0.5, slotWidth * 0.6);
  const barDepth = barWidth * 0.82;

  const plinthEnter = spring({
    frame: Math.max(0, frame - startFrame),
    fps,
    config: SPRING_CONFIGS.monolith,
  });

  const plinthBottomY = isMixedPolarity
    ? zeroY - maxNegH - 0.14
    : zeroY - 0.08;

  return (
    <group position={position}>
      {/* Sleek translucent architectural datum plinth */}
      <group scale={[plinthEnter, 1, 1]}>
        <mesh position={[0, plinthBottomY, 0]}>
          <boxGeometry args={[width + 0.18, 0.042, 0.72]} />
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

        {/* Front titanium edge bezel on datum plinth */}
        <mesh position={[0, plinthBottomY + 0.022, 0.36]}>
          <boxGeometry args={[width + 0.18, 0.014, 0.018]} />
          <meshStandardMaterial
            color={COLORS.brushedTitanium}
            emissive={COLORS.brushedTitanium}
            emissiveIntensity={0.48}
            metalness={0.92}
            roughness={0.16}
          />
        </mesh>

        {/* Precision Bullion Gold zero-baseline datum rail */}
        <mesh position={[0, zeroY, 0.3]}>
          <boxGeometry args={[width + 0.14, 0.02, 0.022]} />
          <meshStandardMaterial
            color={COLORS.bullionGold}
            emissive={COLORS.bullionGold}
            emissiveIntensity={0.95}
            metalness={0.92}
            roughness={0.14}
          />
        </mesh>

        {/* Translucent zero-datum glass plane when mixed polarity */}
        {isMixedPolarity && (
          <mesh position={[0, zeroY, 0]}>
            <boxGeometry args={[width + 0.12, 0.01, 0.68]} />
            <meshPhysicalMaterial
              color={COLORS.brushedTitanium}
              metalness={0.4}
              roughness={0.15}
              transparent
              opacity={0.16}
            />
          </mesh>
        )}
      </group>

      {/* Extruded 3D Monthly Bar Monoliths */}
      {bars.map((entry, idx) => {
        const x =
          count > 1
            ? (idx / (count - 1) - 0.5) * (width - slotWidth * 0.6)
            : 0;
        const isPos = entry.gainPct >= 0;
        const magnitude = Math.abs(entry.gainPct) / maxAbs;
        // Soft square-root compression prevents one outlier month from flattening smaller months
        const visualRatio = Math.max(0.14, Math.pow(magnitude, 0.72));
        const targetHeight = visualRatio * (isPos ? maxPosH : maxNegH);

        const rise = spring({
          frame: Math.max(0, frame - (startFrame + idx * staggerFrames)),
          fps,
          config: SPRING_CONFIGS.monolith,
        });

        const currentHeight = Math.max(0.03, targetHeight * rise);
        const centerY = isPos
          ? zeroY + currentHeight / 2 + 0.015
          : zeroY - currentHeight / 2 - 0.015;
        const capY = isPos
          ? zeroY + currentHeight + 0.035
          : zeroY - currentHeight - 0.035;

        const barColor = isPos ? COLORS.verifiedJade : COLORS.drawdownCrimson;
        const capColor = isPos ? COLORS.jadeBright : COLORS.crimsonDeep;

        return (
          <group key={`${entry.month}-${idx}`} position={[x, 0, 0]}>
            {/* Outer beveled glass/metal monolith body */}
            <mesh position={[0, centerY, 0]}>
              <boxGeometry args={[barWidth, currentHeight, barDepth]} />
              <meshPhysicalMaterial
                color={barColor}
                emissive={barColor}
                emissiveIntensity={0.42}
                metalness={0.32}
                roughness={0.14}
                clearcoat={1.0}
                clearcoatRoughness={0.07}
                transparent
                opacity={0.86}
              />
            </mesh>

            {/* Luminous inner core column for physical glass depth */}
            <mesh position={[0, centerY, 0]}>
              <boxGeometry
                args={[barWidth * 0.52, currentHeight * 0.92, barDepth * 0.52]}
              />
              <meshStandardMaterial
                color={capColor}
                emissive={barColor}
                emissiveIntensity={0.95}
                roughness={0.2}
                metalness={0.4}
              />
            </mesh>

            {/* Specular machined metallic top/bottom cap */}
            <mesh position={[0, capY, 0]}>
              <boxGeometry args={[barWidth * 1.08, 0.04, barDepth * 1.08]} />
              <meshStandardMaterial
                color={isPos ? COLORS.bullionGold : COLORS.brushedTitanium}
                emissive={capColor}
                emissiveIntensity={0.85}
                metalness={0.92}
                roughness={0.12}
              />
            </mesh>

            {/* Subtle base collar resting on zero rail */}
            <mesh position={[0, zeroY + (isPos ? 0.012 : -0.012), 0]}>
              <boxGeometry args={[barWidth * 1.12, 0.022, barDepth * 1.12]} />
              <meshStandardMaterial
                color={COLORS.brushedTitanium}
                metalness={0.9}
                roughness={0.2}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};
