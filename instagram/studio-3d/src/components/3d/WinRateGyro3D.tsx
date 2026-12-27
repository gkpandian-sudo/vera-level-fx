import React, { useMemo } from 'react';
import * as THREE from 'three';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import {
  COLORS,
  SENTIMENT_PALETTE,
  SPRING_CONFIGS,
  type Sentiment,
} from '../../theme/tokens';

export interface WinRateGyro3DProps {
  /** Win rate percentage 0..100 (if 0, displays a sovereign full neutral orbital verification halo). */
  winRate: number;
  /** Sentiment override (defaults to positive for winRate >= 50, neutral for 0, negative otherwise). */
  sentiment?: Sentiment;
  /** World-space position [x, y, z]. */
  position?: [number, number, number];
  /** Primary ring radius in Three.js units (default 1.68). */
  radius?: number;
  /** Frame when gyro arc sweep starts (default 0). */
  startFrame?: number;
  /** Toggle slow counter-rotating inner gold gimbal ring (default true). */
  showInnerGimbal?: boolean;
}

const ARC_TUBULAR_SEGMENTS = 144;
const ARC_RADIAL_SEGMENTS = 14;
const TICK_COUNT = 36;

/**
 * Circular 3D Curve starting at 12 o'clock (0, R, 0) and sweeping clockwise.
 * TubeGeometry orders indices by tubular segment first, allowing zero-allocation
 * deterministic setDrawRange arc sweeps!
 */
class ClockwiseRingCurve extends THREE.Curve<THREE.Vector3> {
  private readonly radius: number;

  constructor(radius: number) {
    super();
    this.radius = radius;
  }

  override getPoint(t: number, optionalTarget = new THREE.Vector3()): THREE.Vector3 {
    // 12 o'clock is PI/2; clockwise subtracts 2*PI*t
    const angle = Math.PI / 2 - t * Math.PI * 2;
    return optionalTarget.set(
      Math.cos(angle) * this.radius,
      Math.sin(angle) * this.radius,
      0
    );
  }
}

/**
 * Coaxial Machined 3D Horological Gyroscope.
 * Features a brushed titanium outer bezel ring, 36 physical 3D tick markers,
 * progressive glowing Jade/Gold 3D torus sweep arc via spring physics,
 * and a slow counter-rotating inner Bullion Gold gimbal accent ring.
 */
export const WinRateGyro3D: React.FC<WinRateGyro3DProps> = ({
  winRate,
  sentiment,
  position = [0, 0.15, 0],
  radius = 1.48,
  startFrame = 0,
  showInnerGimbal = true,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const clampedRate = Math.max(0, Math.min(100, winRate));
  const resolvedSentiment: Sentiment =
    sentiment ??
    (clampedRate === 0
      ? 'neutral'
      : clampedRate >= 50
        ? 'positive'
        : 'negative');
  const palette = SENTIMENT_PALETTE[resolvedSentiment];

  const localFrame = Math.max(0, frame - startFrame);
  const sweepSpring = spring({
    frame: localFrame,
    fps,
    config: SPRING_CONFIGS.gyro,
  });

  const enterSpring = spring({
    frame: localFrame,
    fps,
    config: SPRING_CONFIGS.monolith,
  });

  // When winRate is 0, sweep a dignified 100% sovereign verification orbit in Bullion Gold
  const targetFraction = clampedRate > 0 ? clampedRate / 100 : 1.0;
  const activeFraction = Math.max(
    0.008,
    Math.min(1, targetFraction * sweepSpring)
  );

  const { arcCurve, arcTubeGeo } = useMemo(() => {
    const curve = new ClockwiseRingCurve(radius * 0.86);
    const tube = new THREE.TubeGeometry(
      curve,
      ARC_TUBULAR_SEGMENTS,
      0.072,
      ARC_RADIAL_SEGMENTS,
      false
    );
    return { arcCurve: curve, arcTubeGeo: tube };
  }, [radius]);

  // Deterministically control visible sweep arc length with zero allocations
  const activeSegments = Math.max(
    1,
    Math.floor(activeFraction * ARC_TUBULAR_SEGMENTS)
  );
  arcTubeGeo.setDrawRange(0, activeSegments * ARC_RADIAL_SEGMENTS * 6);

  const tipPoint = arcCurve.getPoint(activeFraction);
  const t = frame / Math.max(1, fps);

  // Subtle architectural gyroscope breathing tilt
  const outerTiltX = Math.sin(t * 0.55) * 0.08 + (1 - enterSpring) * 0.45;
  const outerTiltY = Math.cos(t * 0.48) * 0.12 - (1 - enterSpring) * 0.5;

  const ticks = useMemo(() => {
    return Array.from({ length: TICK_COUNT }, (_, i) => {
      const angle = Math.PI / 2 - (i / TICK_COUNT) * Math.PI * 2;
      const isMajor = i % 9 === 0;
      const isMedium = i % 3 === 0 && !isMajor;
      return {
        index: i,
        angle,
        isMajor,
        isMedium,
        x: Math.cos(angle) * (radius * 1.02),
        y: Math.sin(angle) * (radius * 1.02),
      };
    });
  }, [radius]);

  return (
    <group
      position={position}
      rotation={[outerTiltX, outerTiltY, 0]}
      scale={0.82 + 0.18 * enterSpring}
    >
      {/* Recessed obsidian dial disc backing (keeps foreground HUD numerals razor-legible) */}
      <mesh position={[0, 0, -0.14]}>
        <cylinderGeometry args={[radius * 0.78, radius * 0.78, 0.06, 64]} />
        <meshPhysicalMaterial
          color={COLORS.obsidianVault}
          metalness={0.5}
          roughness={0.28}
          clearcoat={0.9}
          transparent
          opacity={0.78}
        />
      </mesh>

      {/* Outer coaxial machined titanium bezel ring */}
      <mesh>
        <torusGeometry args={[radius * 1.08, 0.042, 18, 96]} />
        <meshPhysicalMaterial
          color={COLORS.brushedTitanium}
          metalness={0.92}
          roughness={0.2}
          clearcoat={0.7}
          emissive={COLORS.sovereignNavy}
          emissiveIntensity={0.3}
        />
      </mesh>

      {/* Recessed track channel behind the glowing win-rate sweep arc */}
      <mesh position={[0, 0, -0.02]}>
        <torusGeometry args={[radius * 0.86, 0.048, 14, 96]} />
        <meshStandardMaterial
          color={COLORS.sovereignNavy}
          metalness={0.75}
          roughness={0.35}
        />
      </mesh>

      {/* 36 physical 3D precision tick markers around the dial */}
      <group>
        {ticks.map((tick) => {
          const tickLength = tick.isMajor
            ? 0.16
            : tick.isMedium
              ? 0.11
              : 0.065;
          const tickWidth = tick.isMajor ? 0.028 : 0.016;
          const tickColor = tick.isMajor
            ? COLORS.bullionGold
            : COLORS.brushedTitanium;
          const lit = tick.index / TICK_COUNT <= activeFraction;

          return (
            <mesh
              key={tick.index}
              position={[tick.x, tick.y, 0.035]}
              rotation={[0, 0, tick.angle - Math.PI / 2]}
            >
              <boxGeometry args={[tickWidth, tickLength, 0.04]} />
              <meshStandardMaterial
                color={tickColor}
                emissive={lit ? palette.hex : tickColor}
                emissiveIntensity={lit ? 0.75 : tick.isMajor ? 0.45 : 0.15}
                metalness={0.9}
                roughness={0.18}
              />
            </mesh>
          );
        })}
      </group>

      {/* Progressive glowing Jade/Gold 3D sweep arc */}
      <mesh geometry={arcTubeGeo} position={[0, 0, 0.04]}>
        <meshPhysicalMaterial
          color={palette.hex}
          emissive={palette.hex}
          emissiveIntensity={1.05}
          metalness={0.35}
          roughness={0.14}
          clearcoat={1.0}
          clearcoatRoughness={0.08}
        />
      </mesh>

      {/* Leading luminous sapphire/jade calibration bead at active arc tip */}
      <group position={[tipPoint.x, tipPoint.y, 0.06]}>
        <mesh>
          <sphereGeometry args={[0.105, 20, 20]} />
          <meshStandardMaterial
            color="#FFFFFF"
            emissive={palette.rimHex}
            emissiveIntensity={2.0}
            roughness={0.1}
          />
        </mesh>
        <pointLight
          color={palette.hex}
          intensity={4.5}
          distance={3.6}
          decay={2}
        />
      </group>

      {/* Slow counter-rotating inner Bullion Gold gimbal ring */}
      {showInnerGimbal && (
        <group rotation={[t * 0.28 + 0.35, -t * 0.42, t * 0.18]}>
          <mesh>
            <torusGeometry args={[radius * 0.68, 0.02, 12, 84]} />
            <meshStandardMaterial
              color={COLORS.bullionGold}
              emissive={COLORS.bullionGold}
              emissiveIntensity={0.55}
              metalness={0.94}
              roughness={0.14}
            />
          </mesh>
          {/* Twin gimbal axial nodes */}
          {[-1, 1].map((dir) => (
            <mesh key={dir} position={[dir * radius * 0.68, 0, 0]}>
              <octahedronGeometry args={[0.055, 0]} />
              <meshStandardMaterial
                color={COLORS.goldBright}
                emissive={COLORS.bullionGold}
                emissiveIntensity={0.9}
                metalness={0.92}
                roughness={0.12}
              />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
};
