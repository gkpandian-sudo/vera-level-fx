import React, { useMemo } from 'react';
import * as THREE from 'three';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import {
  COLORS,
  SENTIMENT_PALETTE,
  SPRING_CONFIGS,
  type Sentiment,
} from '../../theme/tokens';

export interface GlassMonolith3DProps {
  /** World-space position [x, y, z]. */
  position?: [number, number, number];
  /** Resting Euler rotation [rx, ry, rz] in radians. */
  rotation?: [number, number, number];
  /** Slab width in Three.js units (default 3.2). */
  width?: number;
  /** Slab height in Three.js units (default 2.0). */
  height?: number;
  /** Extrusion thickness in Three.js units (default 0.22). */
  depth?: number;
  /** Corner radius of the extruded slab (default 0.16). */
  cornerRadius?: number;
  /** Bevel size around slab edges (default 0.05). */
  bevelSize?: number;
  /** Polarity accent driving edge trim and internal glow. */
  sentiment?: Sentiment;
  /** Explicit hex override for the metallic/emissive edge accent. */
  accentColor?: string;
  /** Frame delay before spring entrance starts (default 0). */
  delayFrames?: number;
  /** Subtle deterministic vertical breathing float amplitude (default 0.05). */
  floatAmplitude?: number;
  /** Multiplier for the entrance tilt rotation (default 1). */
  tiltStrength?: number;
  /** Show brushed titanium / gold wireframe rim edges (default true). */
  showWireframeRim?: boolean;
  /** Optional 3D children mounted in monolith local space. */
  children?: React.ReactNode;
}

function createRoundedRectShape(
  width: number,
  height: number,
  radius: number
): THREE.Shape {
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw * 0.45, hh * 0.45);
  const shape = new THREE.Shape();

  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  return shape;
}

/**
 * Extruded beveled 3D dark-glass architectural monolith with brushed titanium/gold
 * wireframe rim, clearcoat reflections, and deterministic spring entrance.
 */
export const GlassMonolith3D: React.FC<GlassMonolith3DProps> = ({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  width = 3.2,
  height = 2.0,
  depth = 0.22,
  cornerRadius = 0.16,
  bevelSize = 0.05,
  sentiment = 'neutral',
  accentColor,
  delayFrames = 0,
  floatAmplitude = 0.05,
  tiltStrength = 1,
  showWireframeRim = true,
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const resolvedAccent = accentColor ?? SENTIMENT_PALETTE[sentiment].hex;

  const enter = spring({
    frame: Math.max(0, frame - delayFrames),
    fps,
    config: SPRING_CONFIGS.monolith,
  });

  const t = frame / Math.max(1, fps);
  const floatY = Math.sin(t * 1.15 + delayFrames * 0.1) * floatAmplitude;
  const subtleYaw = Math.sin(t * 0.65 + delayFrames * 0.05) * 0.045 * tiltStrength;

  // Entrance transforms from slightly recessed depth + tilted angle
  const zOffset = interpolate(enter, [0, 1], [-1.35, 0]);
  const yOffset = interpolate(enter, [0, 1], [-0.45, 0]);
  const rotYEnter = interpolate(enter, [0, 1], [0.52 * tiltStrength, 0]);
  const rotXEnter = interpolate(enter, [0, 1], [-0.22 * tiltStrength, 0]);
  const scale = interpolate(enter, [0, 1], [0.84, 1]);

  const { slabGeometry, edgesGeometry } = useMemo(() => {
    const shape = createRoundedRectShape(width, height, cornerRadius);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: bevelSize,
      bevelSize,
      bevelOffset: 0,
      bevelSegments: 4,
      curveSegments: 16,
    });
    // Center along Z so front and back faces are symmetric around z = 0
    geo.translate(0, 0, -depth / 2);
    geo.computeVertexNormals();

    const edges = new THREE.EdgesGeometry(geo, 24);
    return { slabGeometry: geo, edgesGeometry: edges };
  }, [width, height, depth, cornerRadius, bevelSize]);

  const stripY = height / 2 + bevelSize * 0.35;
  const frontZ = depth / 2 + bevelSize + 0.008;

  return (
    <group
      position={[
        position[0],
        position[1] + yOffset + floatY,
        position[2] + zOffset,
      ]}
      rotation={[
        rotation[0] + rotXEnter,
        rotation[1] + rotYEnter + subtleYaw,
        rotation[2],
      ]}
      scale={scale}
    >
      {/* Primary beveled frosted sovereign-navy architectural glass slab */}
      <mesh geometry={slabGeometry}>
        <meshPhysicalMaterial
          color="#133362"
          metalness={0.34}
          roughness={0.12}
          clearcoat={1.0}
          clearcoatRoughness={0.06}
          reflectivity={0.98}
          transparent
          opacity={0.76}
          emissive="#0C254B"
          emissiveIntensity={0.58}
        />
      </mesh>

      {/* Internal recessed brushed-navy optical core reflecting sentiment light */}
      <mesh position={[0, 0, -depth * 0.14]}>
        <boxGeometry args={[width * 0.9, height * 0.88, depth * 0.22]} />
        <meshStandardMaterial
          color="#0D274C"
          metalness={0.78}
          roughness={0.26}
          emissive={resolvedAccent}
          emissiveIntensity={0.14}
          transparent
          opacity={0.72}
        />
      </mesh>

      {/* Subtle diagonal glass specular reflection sheen across front face */}
      <mesh position={[0, height * 0.08, frontZ - 0.004]}>
        <planeGeometry args={[width * 0.88, height * 0.82]} />
        <meshBasicMaterial
          color={COLORS.brushedTitanium}
          transparent
          opacity={0.07}
          depthWrite={false}
        />
      </mesh>

      {/* Precision wireframe titanium/gold rim catching studio lights */}
      {showWireframeRim && (
        <lineSegments geometry={edgesGeometry}>
          <lineBasicMaterial
            color={COLORS.brushedTitanium}
            transparent
            opacity={0.74}
          />
        </lineSegments>
      )}

      {/* Top machined specular bullion-gold/sentiment hairline bar */}
      <mesh position={[0, stripY, 0]}>
        <boxGeometry args={[width * 0.82, 0.026, depth + bevelSize * 1.4]} />
        <meshStandardMaterial
          color={resolvedAccent}
          emissive={resolvedAccent}
          emissiveIntensity={0.9}
          metalness={0.85}
          roughness={0.18}
        />
      </mesh>

      {/* Left vertical brushed-gold precision instrument accent rail */}
      <mesh position={[-width / 2 - bevelSize * 0.45, 0, frontZ * 0.35]}>
        <boxGeometry args={[0.022, height * 0.64, 0.045]} />
        <meshStandardMaterial
          color={COLORS.bullionGold}
          emissive={COLORS.bullionGold}
          emissiveIntensity={0.55}
          metalness={0.92}
          roughness={0.16}
        />
      </mesh>

      {/* Subtle corner titanium studs on front face */}
      {[
        [-width * 0.44, height * 0.42],
        [width * 0.44, height * 0.42],
        [-width * 0.44, -height * 0.42],
        [width * 0.44, -height * 0.42],
      ].map(([cx, cy], idx) => (
        <mesh key={idx} position={[cx, cy, frontZ]}>
          <boxGeometry args={[0.05, 0.014, 0.012]} />
          <meshStandardMaterial
            color={COLORS.brushedTitanium}
            metalness={0.9}
            roughness={0.2}
            emissive={COLORS.brushedTitanium}
            emissiveIntensity={0.25}
          />
        </mesh>
      ))}

      {children}
    </group>
  );
};
