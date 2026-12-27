import React, { useLayoutEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { SPRING_CONFIGS } from '../../theme/tokens';
import type { CameraPreset } from '../../types/reelProps';

export type CameraRigPreset =
  | CameraPreset
  | 'orbit'
  | 'chart-glide'
  | 'vault-low';

export interface CameraRig3DProps {
  /** Camera choreography preset (supports both ReelPayload CameraPreset and 3D stage presets). */
  preset?: CameraRigPreset;
  /** Optional look-at target override [x, y, z]. */
  target?: [number, number, number];
  /** Optional additive position offset [x, y, z]. */
  positionOffset?: [number, number, number];
  /** Perspective field of view in degrees (default 40 for telephoto architectural framing). */
  fov?: number;
  /** Multiplier for deterministic micro-handheld architectural sway (0 disables sway). */
  swayIntensity?: number;
  /** Optional explicit 0..1 timeline progress override. */
  progress?: number;
  /** Frame offset for local sequence timing. */
  startFrame?: number;
  /** Span in frames for dolly/orbit progression (defaults to composition duration). */
  durationFrames?: number;
}

interface CameraPose {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}

function computeCameraPose(
  preset: CameraRigPreset,
  progress: number,
  introSpring: number,
  tSec: number,
  swayIntensity: number,
  baseFov: number
): CameraPose {
  // Subtle deterministic architectural handheld sway (zero Math.random, zero delta)
  const swayX = Math.sin(tSec * 0.72) * 0.065 * swayIntensity;
  const swayY = Math.cos(tSec * 0.54 + 0.8) * 0.045 * swayIntensity;
  const swayTargetY = Math.sin(tSec * 0.45) * 0.025 * swayIntensity;

  switch (preset) {
    case 'orbit': {
      // Smooth sovereign crane-orbit framed generously for 9:16 portrait sculptures
      const angle = interpolate(progress, [0, 1], [-0.26, 0.26], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      const radius = interpolate(progress, [0, 1], [10.4, 9.6], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      const y = interpolate(progress, [0, 1], [1.45, 0.72], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      return {
        position: [
          Math.sin(angle) * radius + swayX,
          y + swayY,
          Math.cos(angle) * radius,
        ],
        target: [0, 0.1 + swayTargetY, 0],
        fov: baseFov,
      };
    }

    case 'chart-glide': {
      // Controlled lateral architectural dolly keeping full candlestick width inside 9:16 frame
      const x = interpolate(progress, [0, 1], [-0.52, 0.52], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      const y = interpolate(progress, [0, 1], [1.15, 0.72], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      const z = interpolate(progress, [0, 1], [11.0, 10.2], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      return {
        position: [x + swayX * 0.7, y + swayY * 0.7, z],
        target: [x * 0.25, 0.05 + swayTargetY, 0],
        fov: baseFov + 2,
      };
    }

    case 'vault-low': {
      // Heroic low-angle monolithic perspective looking slightly upward
      const x = interpolate(progress, [0, 1], [-0.65, 0.5], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      const y = interpolate(progress, [0, 1], [-0.95, -0.45], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      const z = interpolate(progress, [0, 1], [9.8, 9.0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      return {
        position: [x + swayX, y + swayY, z],
        target: [0, 0.35 + swayTargetY, 0],
        fov: baseFov + 2,
      };
    }

    case 'desk': {
      // Elevated 3/4 institutional desk view looking down at telemetry plinth
      const angle = interpolate(progress, [0, 1], [-0.22, 0.18], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      const radius = interpolate(progress, [0, 1], [10.2, 9.5], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      return {
        position: [
          Math.sin(angle) * radius + swayX * 0.6,
          2.25 + swayY * 0.6,
          Math.cos(angle) * radius,
        ],
        target: [0, -0.15 + swayTargetY, 0],
        fov: baseFov,
      };
    }

    case 'cinematic': {
      // Signature Sovereign Vault crane push-in framed cleanly for 9:16 portrait
      const introZ = interpolate(introSpring, [0, 1], [1.2, 0]);
      const angle = interpolate(progress, [0, 1], [-0.2, 0.18], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      const radius =
        interpolate(progress, [0, 1], [9.6, 8.7], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        }) + introZ;
      const y = interpolate(progress, [0, 1], [1.05, 0.45], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      return {
        position: [
          Math.sin(angle) * radius + swayX,
          y + swayY,
          Math.cos(angle) * radius,
        ],
        target: [0, 0.12 + swayTargetY, 0],
        fov: baseFov,
      };
    }

    case 'hero':
    default: {
      // Controlled dolly-in straight toward the central monolith / gyro
      const introZ = interpolate(introSpring, [0, 1], [1.0, 0]);
      const z =
        interpolate(progress, [0, 1], [9.4, 8.6], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        }) + introZ;
      const x = interpolate(progress, [0, 1], [-0.3, 0.3], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      const y = interpolate(progress, [0, 1], [0.65, 0.35], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      return {
        position: [x + swayX, y + swayY, z],
        target: [0, 0.12 + swayTargetY, 0],
        fov: baseFov,
      };
    }
  }
}

/**
 * 100% Deterministic Frame-Driven 3D Camera Controller.
 * Derives every position, target, sway, and FOV from Remotion's useCurrentFrame().
 */
export const CameraRig3D: React.FC<CameraRig3DProps> = ({
  preset = 'hero',
  target,
  positionOffset = [0, 0, 0],
  fov = 44,
  swayIntensity = 1,
  progress,
  startFrame = 0,
  durationFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const { camera } = useThree();

  const localFrame = Math.max(0, frame - startFrame);
  const span = Math.max(1, durationFrames ?? durationInFrames);
  const derivedProgress =
    progress !== undefined
      ? Math.max(0, Math.min(1, progress))
      : Math.min(1, localFrame / span);

  const introSpring = spring({
    frame: localFrame,
    fps,
    config: SPRING_CONFIGS.cinematic,
    durationInFrames: 45,
  });

  const tSec = frame / Math.max(1, fps);
  const pose = computeCameraPose(
    preset,
    derivedProgress,
    introSpring,
    tSec,
    swayIntensity,
    fov
  );

  const px = pose.position[0] + positionOffset[0];
  const py = pose.position[1] + positionOffset[1];
  const pz = pose.position[2] + positionOffset[2];
  const tx = target ? target[0] : pose.target[0];
  const ty = target ? target[1] : pose.target[1];
  const tz = target ? target[2] : pose.target[2];

  const applyCamera = () => {
    camera.position.set(px, py, pz);
    camera.lookAt(tx, ty, tz);
    if ((camera as THREE.PerspectiveCamera).isPerspectiveCamera) {
      const persp = camera as THREE.PerspectiveCamera;
      if (Math.abs(persp.fov - pose.fov) > 0.01) {
        persp.fov = pose.fov;
        persp.updateProjectionMatrix();
      }
    }
    camera.updateMatrixWorld();
  };

  // Apply synchronously so the very first headless WebGL capture frame uses the exact camera pose
  applyCamera();

  useLayoutEffect(() => {
    applyCamera();
  });

  return null;
};
