import { AudioModule, createAudioPlayer, requestRecordingPermissionsAsync } from 'expo-audio';

import { ensureRecordingPermission, playSource, recordAudio } from '@/features/copilot/voice/audio';

jest.mock('expo-audio', () => ({
  AudioModule: { AudioRecorder: jest.fn() },
  createAudioPlayer: jest.fn(),
  requestRecordingPermissionsAsync: jest.fn(),
  setAudioModeAsync: async () => {},
  RecordingPresets: { HIGH_QUALITY: {} },
}));

beforeEach(() => {
  jest.clearAllMocks();
});

test('denied microphone permission never starts a recording', async () => {
  jest.mocked(requestRecordingPermissionsAsync).mockResolvedValue({
    granted: false,
  } as Awaited<ReturnType<typeof requestRecordingPermissionsAsync>>);
  await expect(recordAudio(new AbortController().signal, () => 'submit')).rejects.toMatchObject({
    issue: 'permission',
  });
});

test('aborting playback pauses and removes the player', async () => {
  const removeListener = jest.fn();
  const player = {
    play: jest.fn(),
    pause: jest.fn(),
    remove: jest.fn(),
    addListener: jest.fn(() => ({ remove: removeListener })),
  };
  jest
    .mocked(createAudioPlayer)
    .mockReturnValue(player as unknown as ReturnType<typeof createAudioPlayer>);
  const control = new AbortController();
  const playback = playSource('file:///answer.mp3', control.signal);
  await Promise.resolve();
  expect(player.play).toHaveBeenCalledTimes(1);
  control.abort();
  await playback;
  expect(player.pause).toHaveBeenCalledTimes(1);
  expect(player.remove).toHaveBeenCalledTimes(1);
  expect(removeListener).toHaveBeenCalledTimes(1);
});

test('uses voice_recognition source, polls every 50 ms, and skips permission when already checked', async () => {
  jest.useFakeTimers();
  try {
    jest.mocked(requestRecordingPermissionsAsync).mockResolvedValue({
      granted: true,
    } as Awaited<ReturnType<typeof requestRecordingPermissionsAsync>>);
    const prepareToRecordAsync = jest.fn(async () => {});
    const recorderInstances: { options: unknown; stop: jest.Mock }[] = [];
    const nativeAudio = AudioModule as unknown as { AudioRecorder: jest.Mock };
    nativeAudio.AudioRecorder.mockImplementation((options: unknown) => {
      const stop = jest.fn(async () => {});
      const instance = {
        options,
        uri: undefined,
        prepareToRecordAsync,
        record: jest.fn(),
        getStatus: () => ({ isRecording: true, fileSize: 10, metering: -25 }),
        stop,
        release: jest.fn(),
      };
      recorderInstances.push(instance);
      return instance;
    });

    const controller = new AbortController();
    await ensureRecordingPermission(controller.signal);
    expect(requestRecordingPermissionsAsync).toHaveBeenCalledTimes(1);

    const ticks: number[] = [];
    const pending = recordAudio(
      controller.signal,
      (_status, elapsed) => {
        ticks.push(elapsed);
        if (ticks.length >= 2) return 'discard';
      },
      undefined,
      { permissionChecked: true },
    );
    await Promise.resolve();
    await Promise.resolve();
    await jest.advanceTimersByTimeAsync(100);
    await pending;

    expect(requestRecordingPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(prepareToRecordAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        android: expect.objectContaining({ audioSource: 'voice_recognition' }),
      }),
    );
    expect(ticks.length).toBeGreaterThanOrEqual(2);
  } finally {
    jest.useRealTimers();
  }
});

test('allows a transient external pause that resumes, and rejects only after 2.5 s paused', async () => {
  jest.useFakeTimers();
  try {
    let listener!: (status: Record<string, unknown>) => void;
    const player = {
      play: jest.fn(),
      pause: jest.fn(),
      remove: jest.fn(),
      addListener: jest.fn((_event: string, cb: typeof listener) => {
        listener = cb;
        return { remove: jest.fn() };
      }),
    };
    jest
      .mocked(createAudioPlayer)
      .mockReturnValue(player as unknown as ReturnType<typeof createAudioPlayer>);

    const transient = playSource('file:///answer.mp3', new AbortController().signal);
    await Promise.resolve();
    listener({ playing: false, isBuffering: true, didJustFinish: false });
    listener({ playing: true, isBuffering: false, didJustFinish: false });
    listener({ playing: false, isBuffering: false, didJustFinish: false });
    await jest.advanceTimersByTimeAsync(1_000);
    listener({ playing: true, isBuffering: false, didJustFinish: false });
    listener({ didJustFinish: true });
    await expect(transient).resolves.toBeUndefined();

    const sustained = playSource('file:///answer.mp3', new AbortController().signal);
    const rejection = expect(sustained).rejects.toMatchObject({ issue: 'failed' });
    await Promise.resolve();
    listener({ playing: true, isBuffering: false, didJustFinish: false });
    listener({ playing: false, isBuffering: false, didJustFinish: false });
    await jest.advanceTimersByTimeAsync(2_499);
    listener({ playing: false, isBuffering: false, didJustFinish: false });
    await jest.advanceTimersByTimeAsync(1);
    await rejection;
  } finally {
    jest.useRealTimers();
  }
});
