import { Canvas, Picture, Skia, type SkPicture } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import {
  cancelAnimation,
  Easing,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useCSSVariable } from 'uniwind';

import type { VoicePhase } from '@/features/copilot/voice/use-voice-session';
import { asCssColor } from '@/lib/color';

const BAYER_8X8 = [
  0, 48, 12, 60, 3, 51, 15, 63, 32, 16, 44, 28, 35, 19, 47, 31, 8, 56, 4, 52, 11, 59, 7, 55, 40, 24,
  36, 20, 43, 27, 39, 23, 2, 50, 14, 62, 1, 49, 13, 61, 34, 18, 46, 30, 33, 17, 45, 29, 10, 58, 6,
  54, 9, 57, 5, 53, 42, 26, 38, 22, 41, 25, 37, 21,
].map((n) => (n + 0.5) / 64);

const STEP_PX = 5;
const CELL_PX = 4.5;
const IDLE_DURATION_MS = 4000;

function drawField(
  size: number,
  phase: VoicePhase,
  lv: number,
  t: number,
  reduced: boolean,
  primary: string,
  primaryStrong: string,
): SkPicture {
  'worklet';
  const recorder = Skia.PictureRecorder();
  const canvas = recorder.beginRecording(Skia.XYWHRect(0, 0, size, size));
  if (phase === 'idle') return recorder.finishRecordingAsPicture();

  const cols = Math.floor(size / STEP_PX);
  const paintPrimary = Skia.Paint();
  paintPrimary.setAntiAlias(false);
  paintPrimary.setColor(Skia.Color(primary));

  const paintStrong = Skia.Paint();
  paintStrong.setAntiAlias(false);
  paintStrong.setColor(Skia.Color(primaryStrong));

  const tau = Math.PI * 2;
  const scanX = 0.5 + 0.36 * Math.sin(t * tau * 2);

  for (let r = 0; r < cols; r += 1) {
    const ny = (r + 0.5) / cols;
    const dy = ny - 0.54;
    for (let c = 0; c < cols; c += 1) {
      const nx = (c + 0.5) / cols;
      const dx = nx - 0.5;
      const dist = Math.sqrt(dx * dx + dy * dy) * 2;
      if (dist > 0.98) continue;

      const radial = Math.exp(-dist * dist * 2.2);
      const center = Math.exp(-Math.pow((nx - 0.5) * 2.1, 2));
      let energy = 0;

      if (reduced) {
        energy = radial * (phase === 'thinking' ? 0.42 : 0.56);
      } else if (phase === 'starting') {
        energy = radial * (0.3 + 0.14 * Math.sin(t * tau * 2 + dist * 4));
      } else if (phase === 'thinking') {
        const beam = Math.exp(-Math.pow((nx - scanX) * 5.2, 2));
        energy = radial * (0.2 + 0.72 * beam * Math.exp(-Math.pow((ny - 0.62) * 3, 2)));
      } else if (phase === 'speaking') {
        const crest = 0.5 + 0.5 * Math.sin(nx * 7 - t * tau * 3 + Math.cos(t * tau) * 1.2);
        const envelope = 0.42 + 0.24 * Math.sin(t * tau * 2);
        energy = radial * (0.28 + (0.42 + 0.36 * crest) * center * envelope + 0.28 * crest);
      } else {
        const amp = Math.min(1, Math.max(0, lv));
        const ripple = 0.5 + 0.5 * Math.cos(dist * 7.5 - t * tau * 3 + nx * 2);
        energy = radial * (0.28 + amp * 0.72 * center + ripple * (0.16 + amp * 0.24));
      }

      const threshold = BAYER_8X8[(r & 7) * 8 + (c & 7)];
      if (energy <= threshold) continue;

      const strong = energy > 0.66;
      const paint = strong ? paintStrong : paintPrimary;
      paint.setAlphaf(Math.min(0.95, 0.28 + energy * 0.65));
      canvas.drawRect(Skia.XYWHRect(c * STEP_PX, r * STEP_PX, CELL_PX, CELL_PX), paint);
    }
  }

  return recorder.finishRecordingAsPicture();
}

// 8x8 Bayer ordered-dither light field under Wappi matching web DitherHorizon (`palette`: --primary / --primary-strong).
function VoiceStageCanvas({
  size,
  phase,
  level,
}: {
  size: number;
  phase: VoicePhase;
  level: SharedValue<number>;
}) {
  const reduced = useReducedMotion();
  const [rawPrimary, rawPrimaryStrong] = useCSSVariable(['--primary', '--primary-strong']);
  const primary = asCssColor(rawPrimary);
  const primaryStrong = asCssColor(rawPrimaryStrong) ?? primary;
  const clock = useSharedValue(0);

  useEffect(() => {
    if (reduced) {
      cancelAnimation(clock);
      clock.set(0);
      return;
    }
    clock.set(0);
    clock.set(
      withRepeat(withTiming(1, { duration: IDLE_DURATION_MS, easing: Easing.linear }), -1, false),
    );
    return () => cancelAnimation(clock);
  }, [clock, phase, reduced]);

  const picture = useDerivedValue(() => {
    if (!primary || !primaryStrong) {
      return undefined as unknown as SkPicture;
    }
    return drawField(size, phase, level.get(), clock.get(), reduced, primary, primaryStrong);
  });

  if (!primary || !primaryStrong) return null;

  return (
    <Canvas
      testID="voice-stage-field"
      pointerEvents="none"
      style={{ position: 'absolute', width: size, height: size }}
    >
      <Picture picture={picture} />
    </Canvas>
  );
}

export function VoiceStageField({
  size,
  phase,
  level,
}: {
  size: number;
  phase: VoicePhase;
  level: SharedValue<number>;
}) {
  if (phase === 'idle' || typeof Skia.PictureRecorder !== 'function') return null;
  return <VoiceStageCanvas size={size} phase={phase} level={level} />;
}
