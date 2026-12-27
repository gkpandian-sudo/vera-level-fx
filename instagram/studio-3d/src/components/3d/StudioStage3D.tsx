import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { ThreeCanvas } from '@remotion/three';
import * as THREE from 'three';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { COLORS, SENTIMENT_PALETTE, type Sentiment } from '../../theme/tokens';
import { CameraRig3D, type CameraRigPreset } from './CameraRig3D';

export interface StudioStage3DProps {
  /** Dynamic polarity driving key bounce light, floor sheen, and ambient motes. */
  sentiment?: Sentiment;
  /** Camera preset passed to CameraRig3D. */
  cameraPreset?: CameraRigPreset;
  /** Optional camera look-at override. */
  cameraTarget?: [number, number, number];
  /** Optional camera position offset. */
  cameraPositionOffset?: [number, number, number];
  /** Perspective FOV in degrees (default 40). */
  cameraFov?: number;
  /** Micro-handheld sway intensity (default 1). */
  cameraSway?: number;
  /** Toggle architectural backdrop orbital rings (default true). */
  showOrbitalRings?: boolean;
  /** Toggle reflective procedural grid floor (default true). */
  showFloorGrid?: boolean;
  /** Toggle floating crystalline dust motes (default true). */
  showDustMotes?: boolean;
  /** Number of 3D dust motes (default 64). */
  particleCount?: number;
  /** Y elevation of the reflective studio floor (default -2.35). */
  floorY?: number;
  /** Ambient fill multiplier (default 0.5). */
  ambientIntensity?: number;
  /** Optional container style overrides. */
  style?: React.CSSProperties;
  /** 3D scene children rendered inside the Sovereign Trading Vault stage. */
  children?: React.ReactNode;
}

const FLOOR_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPosition.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const FLOOR_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uBaseColor;
  uniform vec3 uVaultColor;
  uniform vec3 uGridColor;
  uniform vec3 uAccentColor;
  uniform vec3 uGoldColor;
  uniform float uPulse;
  varying vec3 vWorldPos;
  varying vec2 vUv;

  float gridLine(vec2 coord, float spacing, float width) {
    vec2 g = abs(fract(coord / spacing - 0.5) - 0.5) * spacing;
    float d = min(g.x, g.y);
    return 1.0 - smoothstep(0.0, width, d);
  }

  void main() {
    vec2 p = vWorldPos.xz;
    float dist = length(p);

    // Smooth radial fade into Obsidian Vault void
    float radialFade = exp(-dist * 0.105);
    float centerGlow = exp(-dist * 0.24);

    // Minor and major razor-sharp architectural laser grid lines
    float minor = gridLine(p, 0.85, 0.014);
    float major = gridLine(p, 3.4, 0.024);

    // Concentric vault compass rings on the floor
    float ring1 = 1.0 - smoothstep(0.0, 0.032, abs(dist - 2.8));
    float ring2 = 1.0 - smoothstep(0.0, 0.028, abs(dist - 5.6));
    float rings = (ring1 * 0.65 + ring2 * 0.35) * radialFade;

    vec3 col = mix(uVaultColor, uBaseColor, radialFade * 0.94);
    col += uAccentColor * centerGlow * (0.16 + 0.04 * uPulse);
    col += uGridColor * minor * 0.16 * radialFade;
    col += mix(uGridColor, uGoldColor, 0.45) * major * 0.34 * radialFade;
    col += mix(uGoldColor, uAccentColor, 0.35) * rings * 0.45;

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const BACKDROP_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const BACKDROP_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uObsidian;
  uniform vec3 uNavy;
  uniform vec3 uAccent;
  uniform vec3 uGold;
  uniform float uPulse;
  varying vec2 vUv;

  void main() {
    vec2 centered = vUv - vec2(0.5, 0.52);
    float r = length(centered * vec2(1.0, 1.35));

    // Sovereign Navy vault halo + subtle upper gold rim atmosphere
    float navyHalo = exp(-r * 2.35);
    float accentGlow = exp(-length((vUv - vec2(0.5, 0.48)) * vec2(1.1, 1.6)) * 3.1);
    float goldRim = exp(-length((vUv - vec2(0.78, 0.72)) * vec2(1.2, 1.5)) * 3.2);

    vec3 col = mix(uObsidian, uNavy, navyHalo * 0.85);
    col += uAccent * accentGlow * (0.12 + 0.03 * uPulse);
    col += uGold * goldRim * 0.075;

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function deterministicNoise(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

interface MoteSpec {
  baseX: number;
  baseY: number;
  baseZ: number;
  scale: number;
  speedY: number;
  phase: number;
  rotSpeed: number;
  isAccent: boolean;
}

const FloatingDustMotes: React.FC<{
  count: number;
  accentHex: string;
}> = ({ count, accentHex }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const motes = useMemo<MoteSpec[]>(() => {
    const list: MoteSpec[] = [];
    for (let i = 0; i < count; i++) {
      const r1 = deterministicNoise(i * 3.17 + 1);
      const r2 = deterministicNoise(i * 7.31 + 2);
      const r3 = deterministicNoise(i * 11.43 + 3);
      const r4 = deterministicNoise(i * 17.89 + 4);
      const r5 = deterministicNoise(i * 23.11 + 5);
      list.push({
        baseX: (r1 - 0.5) * 9.5,
        baseY: (r2 - 0.5) * 8.5,
        baseZ: -5.5 + r3 * 8.2,
        scale: 0.45 + r4 * 0.95,
        speedY: 0.07 + r5 * 0.12,
        phase: r1 * Math.PI * 2,
        rotSpeed: 0.4 + r4 * 0.8,
        isAccent: i % 3 === 0,
      });
    }
    return list;
  }, [count]);

  const geometry = useMemo(() => new THREE.OctahedronGeometry(0.036, 0), []);
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: COLORS.brushedTitanium,
        emissive: accentHex,
        emissiveIntensity: 0.55,
        metalness: 0.85,
        roughness: 0.2,
        transparent: true,
        opacity: 0.72,
      }),
    [accentHex]
  );

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const goldColor = useMemo(() => new THREE.Color(COLORS.bullionGold), []);
  const titaniumColor = useMemo(() => new THREE.Color(COLORS.brushedTitanium), []);
  const accentColor = useMemo(() => new THREE.Color(accentHex), [accentHex]);

  const t = frame / Math.max(1, fps);

  useLayoutEffect(() => {
    const inst = meshRef.current;
    if (!inst) return;
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      const wrappedY = ((((m.baseY + t * m.speedY) + 4.5) % 9) + 9) % 9 - 4.5;
      const driftX = m.baseX + Math.sin(t * 0.55 + m.phase) * 0.18;
      const driftZ = m.baseZ + Math.cos(t * 0.4 + m.phase) * 0.14;
      const pulse = 0.75 + 0.25 * Math.sin(t * 1.4 + m.phase);

      dummy.position.set(driftX, wrappedY, driftZ);
      dummy.rotation.set(
        t * m.rotSpeed + m.phase,
        t * m.rotSpeed * 0.7,
        m.phase
      );
      dummy.scale.setScalar(m.scale * pulse);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);

      if (m.isAccent) {
        inst.setColorAt(i, accentColor);
      } else if (i % 2 === 0) {
        inst.setColorAt(i, goldColor);
      } else {
        inst.setColorAt(i, titaniumColor);
      }
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) {
      inst.instanceColor.needsUpdate = true;
    }
  }, [motes, t, dummy, accentColor, goldColor, titaniumColor]);

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, count]}
      frustumCulled={false}
    />
  );
};

const BackdropOrbitalRings: React.FC<{ accentHex: string }> = ({ accentHex }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / Math.max(1, fps);

  return (
    <group position={[0, 0.35, -4.6]}>
      {/* Outer Sovereign Titanium Orbital Ring */}
      <mesh rotation={[0.42 + t * 0.05, t * 0.08, 0.18]}>
        <torusGeometry args={[3.9, 0.016, 12, 120]} />
        <meshStandardMaterial
          color={COLORS.brushedTitanium}
          metalness={0.9}
          roughness={0.22}
          emissive={COLORS.sovereignNavy}
          emissiveIntensity={0.4}
          transparent
          opacity={0.42}
        />
      </mesh>

      {/* Mid Bullion Gold Precision Ring */}
      <mesh rotation={[-0.55 - t * 0.06, -t * 0.11, 0.65]}>
        <torusGeometry args={[3.15, 0.014, 12, 108]} />
        <meshStandardMaterial
          color={COLORS.bullionGold}
          metalness={0.92}
          roughness={0.18}
          emissive={COLORS.bullionGold}
          emissiveIntensity={0.35}
          transparent
          opacity={0.5}
        />
      </mesh>

      {/* Inner Sentiment Halo Ring */}
      <mesh rotation={[0.18, t * 0.14, -0.35 + t * 0.04]}>
        <torusGeometry args={[2.35, 0.012, 10, 96]} />
        <meshStandardMaterial
          color={accentHex}
          metalness={0.7}
          roughness={0.25}
          emissive={accentHex}
          emissiveIntensity={0.55}
          transparent
          opacity={0.38}
        />
      </mesh>
    </group>
  );
};

const VaultFloorAndCyclorama: React.FC<{
  floorY: number;
  accentHex: string;
  showFloorGrid: boolean;
}> = ({ floorY, accentHex, showFloorGrid }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / Math.max(1, fps);
  const pulse = 0.5 + 0.5 * Math.sin(t * 1.6);

  const floorMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: FLOOR_VERTEX_SHADER,
      fragmentShader: FLOOR_FRAGMENT_SHADER,
      uniforms: {
        uBaseColor: { value: new THREE.Color(COLORS.sovereignNavy) },
        uVaultColor: { value: new THREE.Color(COLORS.obsidianVault) },
        uGridColor: { value: new THREE.Color(COLORS.brushedTitanium) },
        uAccentColor: { value: new THREE.Color(accentHex) },
        uGoldColor: { value: new THREE.Color(COLORS.bullionGold) },
        uPulse: { value: 0 },
      },
      depthWrite: true,
    });
  }, []);

  const backdropMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: BACKDROP_VERTEX_SHADER,
      fragmentShader: BACKDROP_FRAGMENT_SHADER,
      uniforms: {
        uObsidian: { value: new THREE.Color(COLORS.obsidianVault) },
        uNavy: { value: new THREE.Color(COLORS.sovereignNavy) },
        uAccent: { value: new THREE.Color(accentHex) },
        uGold: { value: new THREE.Color(COLORS.bullionGold) },
        uPulse: { value: 0 },
      },
      depthWrite: false,
    });
  }, []);

  // Synchronously update deterministic uniforms each frame
  floorMaterial.uniforms.uAccentColor.value.set(accentHex);
  floorMaterial.uniforms.uPulse.value = pulse;
  backdropMaterial.uniforms.uAccent.value.set(accentHex);
  backdropMaterial.uniforms.uPulse.value = pulse;

  return (
    <group>
      {/* Cyclorama atmospheric vault wall */}
      <mesh position={[0, 1.0, -14.5]} material={backdropMaterial}>
        <planeGeometry args={[38, 48]} />
      </mesh>

      {/* Reflective procedural grid studio floor */}
      {showFloorGrid && (
        <mesh
          position={[0, floorY, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={floorMaterial}
        >
          <planeGeometry args={[48, 48]} />
        </mesh>
      )}
    </group>
  );
};

const StudioLightingRig: React.FC<{
  sentiment: Sentiment;
  ambientIntensity: number;
  floorY: number;
}> = ({ sentiment, ambientIntensity, floorY }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / Math.max(1, fps);
  const pulse = 0.88 + 0.12 * Math.sin(t * 1.8);
  const palette = SENTIMENT_PALETTE[sentiment];

  return (
    <group>
      {/* Cool Sovereign Navy studio ambient & hemisphere fill */}
      <ambientLight intensity={ambientIntensity} color="#244A7E" />
      <hemisphereLight
        args={[COLORS.brushedTitanium, COLORS.obsidianVault, 0.85]}
      />

      {/* Key directional light: crisp brushed-titanium studio softbox */}
      <directionalLight
        position={[-5.5, 7.5, 8.5]}
        intensity={2.15}
        color={COLORS.brushedTitanium}
      />

      {/* Rim directional light: warm Bullion Gold architectural edge highlight */}
      <directionalLight
        position={[6.2, 6.8, -3.5]}
        intensity={2.4}
        color={COLORS.bullionGold}
      />

      {/* Sentiment key bounce light: dynamic Jade / Crimson / Gold reflection */}
      <pointLight
        position={[0, floorY + 1.6, 3.6]}
        intensity={16 * pulse}
        distance={18}
        decay={1.7}
        color={palette.hex}
      />

      {/* Subtle gold counter-bounce from upper right */}
      <pointLight
        position={[4.2, 3.2, 3.8]}
        intensity={8.5}
        distance={14}
        decay={1.8}
        color={COLORS.bullionGold}
      />
    </group>
  );
};

/**
 * Sovereign Trading Vault — Core 3D WebGL Studio Stage.
 * Wraps @remotion/three <ThreeCanvas> with obsidian fog, reflective grid floor,
 * 3-point studio lighting, floating crystalline motes, orbital rings, and CameraRig3D.
 */
export const StudioStage3D: React.FC<StudioStage3DProps> = ({
  sentiment = 'neutral',
  cameraPreset = 'hero',
  cameraTarget,
  cameraPositionOffset,
  cameraFov = 44,
  cameraSway = 1,
  showOrbitalRings = true,
  showFloorGrid = true,
  showDustMotes = true,
  particleCount = 64,
  floorY = -2.45,
  ambientIntensity = 0.72,
  style,
  children,
}) => {
  const { width, height } = useVideoConfig();
  const palette = SENTIMENT_PALETTE[sentiment];

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.obsidianVault,
        ...style,
      }}
    >
      <ThreeCanvas
        width={width}
        height={height}
        dpr={1}
        camera={{ fov: cameraFov, near: 0.1, far: 75, position: [0, 0.65, 10.6] }}
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.18,
        }}
      >
        <color attach="background" args={[COLORS.obsidianVault]} />
        <fog attach="fog" args={[COLORS.obsidianVault, 15, 36]} />

        <CameraRig3D
          preset={cameraPreset}
          target={cameraTarget}
          positionOffset={cameraPositionOffset}
          fov={cameraFov}
          swayIntensity={cameraSway}
        />

        <StudioLightingRig
          sentiment={sentiment}
          ambientIntensity={ambientIntensity}
          floorY={floorY}
        />

        <VaultFloorAndCyclorama
          floorY={floorY}
          accentHex={palette.hex}
          showFloorGrid={showFloorGrid}
        />

        {showOrbitalRings && <BackdropOrbitalRings accentHex={palette.hex} />}

        {showDustMotes && particleCount > 0 && (
          <FloatingDustMotes count={particleCount} accentHex={palette.hex} />
        )}

        {children}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
