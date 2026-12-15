import { createAudioPlayer, requestRecordingPermissionsAsync } from 'expo-audio';

import { playSource, recordAudio } from '@/features/copilot/voice/audio';

jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(),
  requestRecordingPermissionsAsync: jest.fn(),
  setAudioModeAsync: async () => {},
  RecordingPresets: { HIGH_QUALITY: {} },
}));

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
