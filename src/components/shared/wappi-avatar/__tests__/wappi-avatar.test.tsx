import { act, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { WappiAvatar } from '@/components/shared/wappi-avatar/wappi-avatar';

const advance = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms));

// Every faked frame renders the SVG again, which is slow when the whole suite runs.
jest.setTimeout(30_000);

beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

test('stops asking for frames once an avatar that is not live has settled', async () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  const frames = jest.spyOn(globalThis, 'requestAnimationFrame');
  const avatar = await render(<WappiAvatar state="idle" size={32} />);
  expect(screen.getByTestId('wappi-avatar', { includeHiddenElements: true })).toBeTruthy();
  await avatar.rerender(<WappiAvatar state="happy" size={32} />);
  await advance(4500);
  const asked = frames.mock.calls.length;
  expect(asked).toBeGreaterThan(30);
  await advance(2000);
  expect(frames.mock.calls.length).toBe(asked);
  // Settled: back to the still SVG, no canvas left to keep alive.
  expect(screen.queryByTestId('wappi-avatar-skia', { includeHiddenElements: true })).toBeNull();
});

test('keeps moving while live', async () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  const frames = jest.spyOn(globalThis, 'requestAnimationFrame');
  await render(<WappiAvatar state="working" size={32} live />);
  await advance(5000);
  const asked = frames.mock.calls.length;
  await advance(1000);
  expect(frames.mock.calls.length).toBeGreaterThan(asked);
  // Moving: Skia draws it on the UI thread and the still SVG is out of the way.
  expect(screen.getByTestId('wappi-avatar-skia', { includeHiddenElements: true })).toBeTruthy();
});

test('an unchanged resting avatar schedules no animation frames', async () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  const frames = jest.spyOn(globalThis, 'requestAnimationFrame');
  await render(<WappiAvatar state="idle" size={32} />);
  await advance(100);
  expect(frames).not.toHaveBeenCalled();
});

test('draws a still face when the system asks for reduced motion', async () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  const frames = jest.spyOn(globalThis, 'requestAnimationFrame');
  await render(<WappiAvatar state="playful" size={144} live />);
  await advance(1000);
  expect(frames).not.toHaveBeenCalled();
});

// "playful" starts its beat with the head turned away: the still face must not be that first frame.
test('a still playful avatar looks at the reader', async () => {
  await render(<WappiAvatar state="playful" size={144} />);
  expect(screen.getByTestId('wappi-eye-left', { includeHiddenElements: true })).toBeTruthy();
  expect(screen.getByTestId('wappi-eye-right', { includeHiddenElements: true })).toBeTruthy();
});
