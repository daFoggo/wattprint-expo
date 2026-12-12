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
import { useSharedValue } from 'react-native-reanimated';
import Svg, { ClipPath, Defs, G, Path } from 'react-native-svg';

import { GESTURES } from '@/features/copilot/moods';

import definition from '@/features/copilot/wappi.avatar.json';

import { WappiSkia } from './wappi-skia';

// The web's Wappi (same character file and engine). A resting avatar is a still react-native-svg drawing (cheap, and
// every past answer has one). While it moves, the engine writes each frame into a shared value and a Skia canvas draws
// it on the UI thread, so React does not render per frame. The SVG is the native counterpart of
// @bible-strong/avatar-react's <Avatar>.
const character = characterOf(definition);
const BEHIND_AND_FRONT = Array.from({ length: character.body.nodes.length + 2 }, (_, i) => i);
// A long frame (a stall, a debugger) must not throw the engine ahead.
const MAX_STEP_S = 0.05;
// Building a scene (SVG path strings) costs JS time: render at most 60 times a second even on a 120 Hz screen, and
// slow down to leave the JS thread half free when a scene takes long (a weak phone, a dev build).
const MIN_GAP_MS = 15;
const MAX_GAP_MS = 66;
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
    // Some states open with the head turned away ("playful"), so the still face is taken a second in.
    for (let i = 0; i < 10; i += 1) advanceEngine(created, 0.1);
    return created;
  });
  const [frame, setFrame] = useState(() => renderCharacterFrame(character, engineFrame(engine)));
  const [moving, setMoving] = useState(false);
  const scene = useSharedValue(frame);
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
    const snapshot = () => renderCharacterFrame(character, engineFrame(engine));
    let gap = MIN_GAP_MS;
    const tick = (now: number) => {
      first ??= now;
      if (last !== undefined && now - last < gap) {
        request = requestAnimationFrame(tick);
        return;
      }
      advanceEngine(engine, last === undefined ? 0 : Math.min((now - last) / 1000, MAX_STEP_S));
      last = now;
      const settled = !live && now - first >= SETTLE_MS && engineAtRest(engine);
      if (settled && engineFrame(engine).lids < 0.05) {
        setFrame(snapshot());
        setMoving(false);
        return;
      }
      const started = performance.now();
      scene.set(snapshot());
      gap = Math.min(MAX_GAP_MS, Math.max(MIN_GAP_MS, (performance.now() - started) * 2));
      request = requestAnimationFrame(tick);
    };
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (stopped) return;
      if (!reduce) {
        scene.set(snapshot());
        setMoving(true);
        request = requestAnimationFrame(tick);
        return;
      }
      for (let i = 0; i < 60; i += 1) advanceEngine(engine, 0.1);
      setFrame(snapshot());
      setMoving(false);
    });
    return () => {
      stopped = true;
      cancelAnimationFrame(request);
    };
  }, [engine, scene, state, live, pokes]);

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
      {moving ? <WappiSkia scene={scene} size={size} /> : null}
      <Svg
        testID="wappi-avatar"
        width={size}
        height={size}
        viewBox="-150 -150 300 300"
        style={moving ? { display: 'none' } : undefined}
      >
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
            {geometry.leftVisible ? (
              <Path testID="wappi-eye-left" d={geometry.leftPath} fill={colors.eyes} />
            ) : null}
            {geometry.rightVisible ? (
              <Path testID="wappi-eye-right" d={geometry.rightPath} fill={colors.eyes} />
            ) : null}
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
