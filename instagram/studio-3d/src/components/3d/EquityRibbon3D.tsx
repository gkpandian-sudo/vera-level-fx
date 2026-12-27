import React, { useMemo } from 'react';
import * as THREE from 'three';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import {
  COLORS,
  SENTIMENT_PALETTE,
  SPRING_CONFIGS,
  type Sentiment,
} from '../../theme/tokens';
import type { DailyGainPoint } from '../../types/reelProps';

export interface EquityRibbon3DProps {
  /** Live dailyGain tuples [date, cumulativeGainPct, dailyProfitUsd] from vera-snapshot.json. */
  dailyGain: DailyGainPoint[];
  /** Optional raw numeric values fallback if dailyGain is empty. */
  values?: number[];
  /** Polarity override; auto-inferred from curve slope if omitted. */
  sentiment?: Sentiment;
  /** World-space position [x, y, z]. */
  position?: [number, number, number];
  /** Total horizontal width of the 3D equity sculpture (default 4.8). */
  width?: number;
  /** Total vertical elevation span of the curve (default 2.1). */
  height?: number;
  /** Frame when progressive left-to-right reveal begins (default 0). */
  startFrame?: number;
  /** Duration in frames to draw the ribbon from left to right (default 72). */
  drawDurationFrames?: number;
  /** Which tuple column to plot: 'gain' (cumulative %) or 'profit' (cumulative daily USD). */
  metric?: 'gain' | 'profit';
  /** Show architectural titanium baseline plinth & reference rails (default true). */
  showPlinth?: boolean;
}

const TUBULAR_SEGMENTS = 140;
const RADIAL_SEGMENTS = 12;

function extractNormalizedSeries(
  dailyGain: DailyGainPoint[],
  values: number[] | undefined,
  metric: 'gain' | 'profit'
): { normalized: number[]; slope: number } {
  let raw: number[] = [];

  if (dailyGain && dailyGain.length >= 2) {
    if (metric === 'profit') {
      let running = 0;
      raw = dailyGain.map((pt) => {
        running += pt[2];
        return running;
      });
    } else {
      raw = dailyGain.map((pt) => pt[1]);
      // If cumulative gain % is completely flat, fall back to cumulative daily profit USD
      const spread = Math.max(...raw) - Math.min(...raw);
      if (spread < 1e-6) {
        let running = 0;
        raw = dailyGain.map((pt) => {
          running += pt[2];
          return running;
        });
      }
    }
  } else if (values && values.length >= 2) {
    raw = values;
  } else {
    // Graceful sovereign fallback curve when data is absent
    raw = [0, 0.18, 0.12, 0.35, 0.52, 0.44, 0.68, 0.85, 0.78, 1.0];
  }

  const minVal = Math.min(...raw);
  const maxVal = Math.max(...raw);
  const range = Math.max(maxVal - minVal, 1e-5);
  const normalized = raw.map((v) => (v - minVal) / range);
  const slope = raw[raw.length - 1] - raw[0];

  return { normalized, slope };
}

/**
 * Volumetric 3D Equity Curve Ribbon.
 * Builds a real 3D TubeGeometry + translucent gradient curtain mesh from dailyGain points,
 * progressively revealed left-to-right via deterministic setDrawRange + emissive lead orb.
 */
export const EquityRibbon3D: React.FC<EquityRibbon3DProps> = ({
  dailyGain,
  values,
  sentiment,
  position = [0, -0.15, 0],
  width = 3.75,
  height = 2.0,
  startFrame = 0,
  drawDurationFrames = 72,
  metric = 'gain',
  showPlinth = true,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const { normalized, slope } = useMemo(
    () => extractNormalizedSeries(dailyGain, values, metric),
    [dailyGain, values, metric]
  );

  const resolvedSentiment: Sentiment =
    sentiment ?? (slope > 0 ? 'positive' : slope < 0 ? 'negative' : 'neutral');
  const palette = SENTIMENT_PALETTE[resolvedSentiment];

  const baseY = -height / 2 - 0.18;

  const { curve, tubeGeo, crestGeo, curtainGeo, curtainSegments } = useMemo(() => {
    const count = normalized.length;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < count; i++) {
      const u = count > 1 ? i / (count - 1) : 0;
      const x = (u - 0.5) * width;
      const y = (normalized[i] - 0.5) * height;
      // Subtle forward-curving architectural Z arc for genuine 3D parallax
      const z = Math.sin(u * Math.PI) * 0.42;
      pts.push(new THREE.Vector3(x, y, z));
    }

    const spline = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.35);

    const tube = new THREE.TubeGeometry(
      spline,
      TUBULAR_SEGMENTS,
      0.048,
      RADIAL_SEGMENTS,
      false
    );

    const crestPts = spline
      .getPoints(TUBULAR_SEGMENTS)
      .map((p) => new THREE.Vector3(p.x, p.y + 0.045, p.z + 0.015));
    const crestSpline = new THREE.CatmullRomCurve3(crestPts);
    const crest = new THREE.TubeGeometry(
      crestSpline,
      TUBULAR_SEGMENTS,
      0.014,
      8,
      false
    );

    // Build translucent vertical curtain mesh from spline down to baseline plinth
    const samples = spline.getPoints(TUBULAR_SEGMENTS);
    const positions: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];

    const topColor = new THREE.Color(palette.hex);
    const bottomColor = new THREE.Color(COLORS.obsidianVault);

    for (let i = 0; i < samples.length; i++) {
      const p = samples[i];
      // Top vertex
      positions.push(p.x, p.y - 0.02, p.z);
      colors.push(topColor.r, topColor.g, topColor.b);
      // Bottom vertex
      positions.push(p.x, baseY, p.z);
      colors.push(bottomColor.r * 0.4, bottomColor.g * 0.4, bottomColor.b * 0.4);

      if (i < samples.length - 1) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, b, c, b, d, c);
      }
    }

    const curtain = new THREE.BufferGeometry();
    curtain.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(positions, 3)
    );
    curtain.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    curtain.setIndex(indices);
    curtain.computeVertexNormals();

    return {
      curve: spline,
      tubeGeo: tube,
      crestGeo: crest,
      curtainGeo: curtain,
      curtainSegments: samples.length - 1,
    };
  }, [normalized, width, height, baseY, palette.hex]);

  const localFrame = Math.max(0, frame - startFrame);
  const drawProgress = interpolate(
    localFrame,
    [0, Math.max(1, drawDurationFrames)],
    [0.02, 1],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }
  );

  // Smooth S-curve easing for dramatic reveal
  const easedProgress =
    drawProgress < 0.5
      ? 2 * drawProgress * drawProgress
      : 1 - Math.pow(-2 * drawProgress + 2, 2) / 2;

  const plinthEnter = spring({
    frame: localFrame,
    fps,
    config: SPRING_CONFIGS.monolith,
  });

  // Update draw ranges deterministically (zero GPU reallocation per frame)
  const activeTubeSegs = Math.max(
    1,
    Math.floor(easedProgress * TUBULAR_SEGMENTS)
  );
  tubeGeo.setDrawRange(0, activeTubeSegs * RADIAL_SEGMENTS * 6);
  crestGeo.setDrawRange(0, activeTubeSegs * 8 * 6);
  curtainGeo.setDrawRange(
    0,
    Math.max(1, Math.floor(easedProgress * curtainSegments)) * 6
  );

  const tipPoint = curve.getPointAt(Math.max(0.001, Math.min(1, easedProgress)));
  const t = frame / Math.max(1, fps);
  const orbPulse = 1 + 0.14 * Math.sin(t * 4.5);

  return (
    <group position={position}>
      {/* Translucent luminous vertical curtain */}
      <mesh geometry={curtainGeo}>
        <meshBasicMaterial
          vertexColors
          transparent
          opacity={0.34}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Main 3D sculpted equity tube */}
      <mesh geometry={tubeGeo}>
        <meshPhysicalMaterial
          color={palette.hex}
          emissive={palette.hex}
          emissiveIntensity={0.85}
          metalness={0.35}
          roughness={0.18}
          clearcoat={1}
          clearcoatRoughness={0.08}
        />
      </mesh>

      {/* Crisp upper specular filament catching bullion/titanium light */}
      <mesh geometry={crestGeo}>
        <meshStandardMaterial
          color={COLORS.brushedTitanium}
          emissive={palette.rimHex}
          emissiveIntensity={1.25}
          metalness={0.9}
          roughness={0.12}
        />
      </mesh>

      {/* Leading luminous emissive orb + precision halo ring */}
      <group position={[tipPoint.x, tipPoint.y, tipPoint.z]}>
        <mesh scale={orbPulse}>
          <sphereGeometry args={[0.105, 24, 24]} />
          <meshStandardMaterial
            color="#FFFFFF"
            emissive={palette.rimHex}
            emissiveIntensity={2.2}
            roughness={0.1}
            metalness={0.2}
          />
        </mesh>
        <mesh rotation={[0, t * 1.4, t * 0.7]} scale={1.1 + 0.1 * orbPulse}>
          <torusGeometry args={[0.19, 0.014, 10, 48]} />
          <meshStandardMaterial
            color={COLORS.bullionGold}
            emissive={COLORS.bullionGold}
            emissiveIntensity={1.1}
            metalness={0.9}
            roughness={0.15}
          />
        </mesh>
        <pointLight
          color={palette.hex}
          intensity={5.5}
          distance={4.2}
          decay={2}
        />
      </group>

      {/* Sleek translucent baseline datum rail & reference wires */}
      {showPlinth && (
        <group scale={[plinthEnter, 1, 1]}>
          {/* Translucent sovereign-navy datum rail */}
          <mesh position={[0, baseY - 0.04, 0.12]}>
            <boxGeometry args={[width + 0.18, 0.042, 0.62]} />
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

          {/* Bullion gold front edge hairline */}
          <mesh position={[0, baseY - 0.016, 0.43]}>
            <boxGeometry args={[width + 0.18, 0.014, 0.018]} />
            <meshStandardMaterial
              color={COLORS.bullionGold}
              emissive={COLORS.bullionGold}
              emissiveIntensity={0.78}
              metalness={0.92}
              roughness={0.15}
            />
          </mesh>

          {/* Subtle horizontal elevation reference wires */}
          {[-0.5, 0, 0.5].map((lvl, idx) => (
            <mesh key={idx} position={[0, lvl * height, -0.25]}>
              <boxGeometry args={[width, 0.008, 0.008]} />
              <meshBasicMaterial
                color={COLORS.brushedTitanium}
                transparent
                opacity={idx === 1 ? 0.24 : 0.14}
              />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
};
