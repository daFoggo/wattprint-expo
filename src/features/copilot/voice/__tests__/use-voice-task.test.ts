import { act, renderHook } from '@testing-library/react-native';
import { requestRecordingPermissionsAsync } from 'expo-audio';
import { AppState, type AppStateStatus } from 'react-native';

import { recordAudio } from '@/features/copilot/voice/audio';
import { useVoiceTask } from '@/features/copilot/voice/use-voice-task';

let mockFocused = false;
jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));

jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => () => void) =>
    jest.requireActual('react').useEffect(() => {
      if (mockFocused) return effect();
    }, [effect]),
}));
jest.mock('expo-audio', () => ({
  AudioModule: {
    AudioRecorder: class {
      isRecording = false;
      prepareToRecordAsync = async () => {};
      record = () => {
        this.isRecording = true;
      };
      stop = async () => {
        this.isRecording = false;
      };
      release = () => {};
    },
  },
  requestRecordingPermissionsAsync: jest.fn(),
  setAudioModeAsync: async () => {},
  RecordingPresets: { HIGH_QUALITY: {} },
}));

test('finishes a voice action requested while the screen is unfocused', async () => {
  const { result } = await renderHook(useVoiceTask);
  const action = jest.fn();
  const finish = jest.fn();
  await act(() => result.current.run(action, jest.fn(), finish));
  expect(action).not.toHaveBeenCalled();
  expect(finish).toHaveBeenCalledTimes(1);
});

test.each([true, false])(
  'keeps a pending permission request through Android backgrounding (permission resolves first: %s)',
  async (resolveFirst) => {
    mockFocused = true;
    const handlers = new Set<(state: AppStateStatus) => void>();
    const subscription = jest
      .spyOn(AppState, 'addEventListener')
      .mockImplementation((_, handler) => {
        handlers.add(handler);
        return {
          remove: () => {
            handlers.delete(handler);
          },
        };
      });
    const originalState = AppState.currentState;
    const appState = async (state: AppStateStatus) =>
      act(async () => {
        AppState.currentState = state;
        for (const handler of handlers) handler(state);
      });
    let grant!: () => void;
    jest.mocked(requestRecordingPermissionsAsync).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          grant = () =>
            resolve({
              granted: true,
              status: 'granted',
              expires: 'never',
              canAskAgain: true,
            } as Awaited<ReturnType<typeof requestRecordingPermissionsAsync>>);
        }),
    );
    try {
      const { result } = await renderHook(useVoiceTask);
      await appState('active');
      const onStart = jest.fn();
      const onFinish = jest.fn();
      let signal!: AbortSignal;
      let pending!: Promise<void>;
      await act(async () => {
        pending = result.current.run(
          async (taskSignal) => {
            signal = taskSignal;
            await recordAudio(taskSignal, () => undefined, onStart);
          },
          jest.fn(),
          onFinish,
        );
      });
      await appState('background');
      expect(signal.aborted).toBe(false);
      if (resolveFirst) await act(async () => grant());
      expect(onStart).not.toHaveBeenCalled();
      await appState('active');
      if (!resolveFirst) await act(async () => grant());
      expect(onStart).toHaveBeenCalledTimes(1);
      await appState('background');
      await pending;
      expect(signal.aborted).toBe(true);
      expect(onFinish).toHaveBeenCalledTimes(1);
    } finally {
      mockFocused = false;
      AppState.currentState = originalState;
      subscription.mockRestore();
    }
  },
);

test('notifies onBackground only when an active voice task is aborted by backgrounding', async () => {
  mockFocused = true;
  const handlers = new Set<(state: AppStateStatus) => void>();
  const subscription = jest.spyOn(AppState, 'addEventListener').mockImplementation((_, handler) => {
    handlers.add(handler);
    return {
      remove: () => {
        handlers.delete(handler);
      },
    };
  });
  const originalState = AppState.currentState;
  const appState = async (state: AppStateStatus) =>
    act(async () => {
      AppState.currentState = state;
      for (const handler of handlers) handler(state);
    });
  try {
    const { result } = await renderHook(useVoiceTask);
    await appState('active');
    const onBackground = jest.fn();
    let pending!: Promise<void>;
    await act(async () => {
      pending = result.current.run(
        async (signal) =>
          new Promise<void>((resolve) => {
            signal.addEventListener('abort', () => resolve(), { once: true });
          }),
        jest.fn(),
        jest.fn(),
        onBackground,
      );
    });
    await appState('background');
    await pending;
    expect(onBackground).toHaveBeenCalledTimes(1);
  } finally {
    mockFocused = false;
    AppState.currentState = originalState;
    subscription.mockRestore();
  }
});
