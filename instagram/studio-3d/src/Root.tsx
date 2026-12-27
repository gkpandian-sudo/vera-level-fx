import React from 'react';
import { Composition, Freeze, Still } from 'remotion';
import { VIDEO_CONFIG } from './theme/tokens';
import {
  REEL_DURATIONS_FRAMES,
  REEL_TYPES,
  ReelPayloadSchema,
  THUMB_HERO_FRAMES,
  defaultReelProps,
  type ReelPayload,
  type ReelType,
} from './types/reelProps';
import { REEL_COMPONENT_MAP } from './scenes';

/**
 * Wraps any 3D Reel component frozen on its canonical hero frame so `remotion still Thumb-<type>`
 * captures a settled, fully illuminated 1080×1920 3D WebGL hero thumbnail.
 */
function makeStillComponent(type: ReelType): React.FC<ReelPayload> {
  const ReelComp = REEL_COMPONENT_MAP[type];
  const heroFrame = THUMB_HERO_FRAMES[type];

  const StillWrapper: React.FC<ReelPayload> = (props) => (
    <Freeze frame={heroFrame}>
      <ReelComp {...props} />
    </Freeze>
  );
  StillWrapper.displayName = `Thumb_${type}`;
  return StillWrapper;
}

const STILL_COMPONENT_MAP: Record<ReelType, React.FC<ReelPayload>> = {
  daily: makeStillComponent('daily'),
  weekly: makeStillComponent('weekly'),
  monthly: makeStillComponent('monthly'),
  trust: makeStillComponent('trust'),
  edu: makeStillComponent('edu'),
  transparency: makeStillComponent('transparency'),
  'recovery-plan': makeStillComponent('recovery-plan'),
  broker: makeStillComponent('broker'),
  signup: makeStillComponent('signup'),
  milestone: makeStillComponent('milestone'),
  trades: makeStillComponent('trades'),
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {REEL_TYPES.map((type) => (
        <Composition
          key={`Reel-${type}`}
          id={`Reel-${type}`}
          component={REEL_COMPONENT_MAP[type]}
          durationInFrames={REEL_DURATIONS_FRAMES[type]}
          fps={VIDEO_CONFIG.fps}
          width={VIDEO_CONFIG.width}
          height={VIDEO_CONFIG.height}
          schema={ReelPayloadSchema}
          defaultProps={{
            ...defaultReelProps,
            reelType: type,
          }}
        />
      ))}

      {REEL_TYPES.map((type) => (
        <Still
          key={`Thumb-${type}`}
          id={`Thumb-${type}`}
          component={STILL_COMPONENT_MAP[type]}
          width={VIDEO_CONFIG.width}
          height={VIDEO_CONFIG.height}
          schema={ReelPayloadSchema}
          defaultProps={{
            ...defaultReelProps,
            reelType: type,
          }}
        />
      ))}
    </>
  );
};
