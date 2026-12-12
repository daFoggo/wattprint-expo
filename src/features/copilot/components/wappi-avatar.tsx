import {
  advanceEngine,
  characterOf,
  createAvatarEngine,
  engineAtRest,
  engineFrame,
  pokeEngine,
  renderCharacterFrame,
  seedOfName,
  setEngineState,
} from '@bible-strong/avatar-core';
import { useEffect, useId, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable } from 'react-native';
import Svg, { ClipPath, Defs, G, Path } from 'react-native-svg';

import { GESTURES } from '@/features/copilot/moods';

import definition from '@/features/copilot/wappi.avatar.json';

// The web's Wappi (same character file and engine), drawn with react-native-svg. The renderer below is the native
// counterpart of @bible-strong/avatar-react's <Avatar>.
const character = characterOf(definition);
const BEHIND_AND_FRONT = Array.from({ length: character.body.nodes.length + 2 }, (_, i) => i);
const FRAME_MS = 1000 / 15;
// An avatar that is not `live` plays its state this long, then holds still.
const SETTLE_MS = 3000;

export function WappiAvatar({
  state = 'idle',
  size,
  live = false,
}: {
  state?: string;
  size: number;
  live?: boolean;
}) {
  const id = useId().replace(/:/g, '');
  const [engine] = useState(() => {
    const created = createAvatarEngine({ seed: seedOfName('Wappi'), compact: size < 48 });
    setEngineState(created, state);
    return created;
  });
  const [frame, setFrame] = useState(() => renderCharacterFrame(character, engineFrame(engine)));
  const [pokes, setPokes] = useState(0);
  // Only a change of state plays its beat: past answers mount still.
  const shown = useRef(state);
  const wasLive = useRef(false);

  useEffect(() => {
    const changed = shown.current !== state;
    const shouldAnimate = live || wasLive.current || changed || pokes > 0;
    wasLive.current = live;
    if (!shouldAnimate) return;
    let request = 0;
    let stopped = false;
    let first: number | undefined;
    let last: number | undefined;
    setEngineState(engine, state);
    const gesture = GESTURES[state];
    if (changed && gesture) pokeEngine(engine, gesture);
    shown.current = state;
    const draw = () => setFrame(renderCharacterFrame(character, engineFrame(engine)));
    const tick = (now: number) => {
      first ??= now;
      if (last === undefined || now - last >= FRAME_MS) {
        advanceEngine(engine, last === undefined ? 0 : (now - last) / 1000);
        last = now;
        draw();
        const settled = !live && now - first >= SETTLE_MS && engineAtRest(engine);
        if (settled && engineFrame(engine).lids < 0.05) return;
      }
      request = requestAnimationFrame(tick);
    };
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (stopped) return;
      if (!reduce) {
        request = requestAnimationFrame(tick);
        return;
      }
      for (let i = 0; i < 60; i += 1) advanceEngine(engine, 0.1);
      draw();
    });
    return () => {
      stopped = true;
      cancelAnimationFrame(request);
    };
  }, [engine, state, live, pokes]);

  const { geometry, colors, bodyColors, transform, spinner, opacity } = frame;
  const round = spinner?.round ?? 0;
  const part = (side: 'back' | 'front', index: number) => {
    const d = (side === 'back' ? geometry.backPaths : geometry.frontPaths)[index];
    if (!d) return null;
    const clipped = side === 'front' && geometry.frontClipPaths[index];
    return (
      <Path
        key={index}
        d={d}
        fill={bodyColors[side][index] ?? colors.body}
        clipPath={clipped ? `url(#${id}-front-${index})` : undefined}
      />
    );
  };

  return (
    <Pressable
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      onPress={() => {
        pokeEngine(engine, 'bounce');
        setPokes((n) => n + 1);
      }}
    >
      <Svg testID="wappi-avatar" width={size} height={size} viewBox="-150 -150 300 300">
        <Defs>
          <ClipPath id={`${id}-head`}>
            <Path d={geometry.headPath} />
          </ClipPath>
          {BEHIND_AND_FRONT.map((i) =>
            geometry.frontClipPaths[i] ? (
              <ClipPath key={i} id={`${id}-front-${i}`}>
                <Path d={geometry.frontClipPaths[i]} />
              </ClipPath>
            ) : null,
          )}
        </Defs>
        {spinner?.marks.map((mark, i) => (
          <Path
            key={i}
            d={mark.d}
            opacity={mark.opacity}
            fill={mark.strokeWidth === undefined ? colors.body : 'none'}
            stroke={mark.strokeWidth === undefined ? 'none' : colors.body}
            strokeWidth={mark.strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
        <G transform={`matrix(${transform.join(' ')})`} opacity={opacity}>
          <G opacity={1 - round}>{BEHIND_AND_FRONT.map((i) => part('back', i))}</G>
          {round < 0.999 ? <Path d={geometry.headPath} fill={colors.body} /> : null}
          <G clipPath={`url(#${id}-head)`} opacity={1 - round}>
            {geometry.leftVisible ? <Path d={geometry.leftPath} fill={colors.eyes} /> : null}
            {geometry.rightVisible ? <Path d={geometry.rightPath} fill={colors.eyes} /> : null}
            {geometry.nosePath ? <Path d={geometry.nosePath} fill={colors.eyes} /> : null}
            {geometry.mouthPath ? <Path d={geometry.mouthPath} fill={colors.eyes} /> : null}
          </G>
          <G opacity={1 - round}>{BEHIND_AND_FRONT.map((i) => part('front', i))}</G>
          {spinner && round > 0 ? (
            <Path d={spinner.disc} fill={colors.body} opacity={round} />
          ) : null}
        </G>
      </Svg>
    </Pressable>
  );
}
