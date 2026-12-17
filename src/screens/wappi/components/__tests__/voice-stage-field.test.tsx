import { Skia } from '@shopify/react-native-skia';
import { render, screen } from '@testing-library/react-native';
import { useReducedMotion, useSharedValue } from 'react-native-reanimated';

import { VoiceStageField } from '@/screens/wappi/components/voice-stage-field';

const mockUseCSSVariable = jest.fn(() => ['10 155 84', '6 122 70']);

jest.mock('uniwind', () => ({
  useCSSVariable: () => mockUseCSSVariable(),
}));

jest.mock('@shopify/react-native-skia', () => {
  const { createElement } = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  return {
    Canvas: (props: Record<string, unknown>) =>
      createElement(View, { testID: props.testID, style: props.style }, props.children),
    Picture: (props: { picture?: { get?: () => void } }) => {
      props.picture?.get?.();
      return null;
    },
    Skia: {},
  };
});

function installFakeSkia() {
  const drawRect = jest.fn();
  const picture = { fake: true };
  Object.assign(Skia, {
    PictureRecorder: () => ({
      beginRecording: () => ({ drawRect }),
      finishRecordingAsPicture: () => picture,
    }),
    XYWHRect: (x: number, y: number, w: number, h: number) => ({ x, y, w, h }),
    Paint: () => ({
      setAntiAlias: jest.fn(),
      setColor: jest.fn(),
      setAlphaf: jest.fn(),
    }),
    Color: (c: string) => c,
  });
  return { drawRect };
}

function VoiceFieldHarness({
  phase,
}: {
  phase: 'idle' | 'starting' | 'listening' | 'thinking' | 'speaking';
}) {
  const level = useSharedValue(0.6);
  return <VoiceStageField size={220} phase={phase} level={level} />;
}

beforeEach(() => {
  mockUseCSSVariable.mockReturnValue(['10 155 84', '6 122 70']);
});

afterEach(() => {
  delete (Skia as unknown as Record<string, unknown>).PictureRecorder;
  jest.restoreAllMocks();
});

test('stays dormant when phase is idle or Skia PictureRecorder is absent', async () => {
  installFakeSkia();
  await render(<VoiceFieldHarness phase="idle" />);
  expect(screen.queryByTestId('voice-stage-field')).toBeNull();

  delete (Skia as unknown as Record<string, unknown>).PictureRecorder;
  await render(<VoiceFieldHarness phase="listening" />);
  expect(screen.queryByTestId('voice-stage-field')).toBeNull();
});

test('draws Bayer cells from theme tokens across active phases and respects reduced motion', async () => {
  const { drawRect } = installFakeSkia();
  const reanimated = jest.requireMock('react-native-reanimated') as {
    cancelAnimation: jest.Mock;
    useReducedMotion: jest.Mock;
  };
  reanimated.cancelAnimation.mockClear();

  const { rerender } = await render(<VoiceFieldHarness phase="listening" />);
  expect(screen.getByTestId('voice-stage-field')).toBeTruthy();
  expect(drawRect).toHaveBeenCalled();

  drawRect.mockClear();
  await rerender(<VoiceFieldHarness phase="thinking" />);
  expect(drawRect).toHaveBeenCalled();

  drawRect.mockClear();
  await rerender(<VoiceFieldHarness phase="speaking" />);
  expect(drawRect).toHaveBeenCalled();

  jest.spyOn(reanimated, 'useReducedMotion').mockReturnValue(true);
  await rerender(<VoiceFieldHarness phase="starting" />);
  expect(reanimated.cancelAnimation).toHaveBeenCalled();
  expect(useReducedMotion()).toBe(true);
});
