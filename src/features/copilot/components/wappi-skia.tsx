import type { renderCharacterFrame } from '@bible-strong/avatar-core';
import {
  Canvas,
  ClipOp,
  PaintStyle,
  Picture,
  Skia,
  StrokeCap,
  StrokeJoin,
  type SkCanvas,
  type SkPicture,
} from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

export type WappiScene = ReturnType<typeof renderCharacterFrame>;

// Same drawing order as the SVG in wappi-avatar.tsx, replayed on the UI thread: React never re-renders per frame.
function fill(canvas: SkCanvas, d: string, color: string, alpha = 1) {
  'worklet';
  const path = Skia.Path.MakeFromSVGString(d);
  if (!path) return;
  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  paint.setColor(Skia.Color(color));
  paint.setAlphaf(alpha);
  canvas.drawPath(path, paint);
}

function layer(canvas: SkCanvas, alpha: number) {
  'worklet';
  const paint = Skia.Paint();
  paint.setAlphaf(alpha);
  canvas.saveLayer(paint);
}

function draw(scene: WappiScene, size: number): SkPicture {
  'worklet';
  const { geometry, colors, bodyColors, transform, spinner, opacity } = scene;
  const recorder = Skia.PictureRecorder();
  const canvas = recorder.beginRecording(Skia.XYWHRect(0, 0, size, size));
  // The view box is -150 -150 300 300.
  canvas.scale(size / 300, size / 300);
  canvas.translate(150, 150);

  for (const mark of spinner?.marks ?? []) {
    if (mark.strokeWidth === undefined) {
      fill(canvas, mark.d, colors.body, mark.opacity);
      continue;
    }
    const path = Skia.Path.MakeFromSVGString(mark.d);
    if (!path) continue;
    const paint = Skia.Paint();
    paint.setAntiAlias(true);
    paint.setStyle(PaintStyle.Stroke);
    paint.setStrokeWidth(mark.strokeWidth);
    paint.setStrokeCap(StrokeCap.Round);
    paint.setStrokeJoin(StrokeJoin.Round);
    paint.setColor(Skia.Color(colors.body));
    paint.setAlphaf(mark.opacity ?? 1);
    canvas.drawPath(path, paint);
  }

  canvas.save();
  const [a, b, c, d, e, f] = transform;
  canvas.concat([a, c, e, b, d, f, 0, 0, 1]);
  layer(canvas, opacity);
  const round = spinner?.round ?? 0;
  const body = 1 - round;

  layer(canvas, body);
  geometry.backPaths.forEach((path, i) => fill(canvas, path, bodyColors.back[i] ?? colors.body));
  canvas.restore();

  if (round < 0.999) fill(canvas, geometry.headPath, colors.body);

  const head = Skia.Path.MakeFromSVGString(geometry.headPath);
  layer(canvas, body);
  if (head) canvas.clipPath(head, ClipOp.Intersect, true);
  if (geometry.leftVisible) fill(canvas, geometry.leftPath, colors.eyes);
  if (geometry.rightVisible) fill(canvas, geometry.rightPath, colors.eyes);
  if (geometry.nosePath) fill(canvas, geometry.nosePath, colors.eyes);
  if (geometry.mouthPath) fill(canvas, geometry.mouthPath, colors.eyes);
  canvas.restore();

  layer(canvas, body);
  geometry.frontPaths.forEach((path, i) => {
    const clip = geometry.frontClipPaths[i];
    canvas.save();
    if (clip) {
      const clipPath = Skia.Path.MakeFromSVGString(clip);
      if (clipPath) canvas.clipPath(clipPath, ClipOp.Intersect, true);
    }
    fill(canvas, path, bodyColors.front[i] ?? colors.body);
    canvas.restore();
  });
  canvas.restore();

  if (spinner && round > 0) fill(canvas, spinner.disc, colors.body, round);
  canvas.restore();
  canvas.restore();
  return recorder.finishRecordingAsPicture();
}

/** The avatar while it moves: the engine writes a scene into `scene` and Skia draws it without a React render. */
export function WappiSkia({ scene, size }: { scene: SharedValue<WappiScene>; size: number }) {
  const picture = useDerivedValue(() => draw(scene.get(), size));
  return (
    <Canvas testID="wappi-avatar-skia" style={{ width: size, height: size }}>
      <Picture picture={picture} />
    </Canvas>
  );
}
