import {
  AudioModule,
  createAudioPlayer,
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  type AudioSource,
  type RecorderState,
  type RecordingOptions,
} from 'expo-audio';
import { randomUUID } from 'expo-crypto';
import { File, Paths } from 'expo-file-system';
import { AppState } from 'react-native';

import { maxAudio, VoiceError } from './voice-errors';

const recordingOptions: RecordingOptions = {
  ...RecordingPresets.HIGH_QUALITY,
  numberOfChannels: 1,
  bitRate: 64_000,
  isMeteringEnabled: true,
  android: {
    ...RecordingPresets.HIGH_QUALITY.android,
    audioSource: 'voice_recognition',
  },
};

const foregroundAudio = {
  allowsBackgroundRecording: false,
  shouldPlayInBackground: false,
  playsInSilentMode: true,
  interruptionMode: 'doNotMix',
} as const;

type Decision = 'submit' | 'discard' | undefined;

const permissionRequests = new WeakSet<AbortSignal>();

export function isRequestingRecordingPermission(signal: AbortSignal) {
  return permissionRequests.has(signal);
}

export async function ensureRecordingPermission(signal: AbortSignal) {
  permissionRequests.add(signal);
  try {
    const permission = await requestRecordingPermissionsAsync();
    if (signal.aborted) return;
    if (!permission.granted) throw new VoiceError('permission');
  } finally {
    permissionRequests.delete(signal);
  }

  // Android can deliver the permission result before the activity resumes.
  if (AppState.currentState === 'background') {
    await new Promise<void>((resolve) => {
      const resume = () => {
        subscription.remove();
        signal.removeEventListener('abort', resume);
        resolve();
      };
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') resume();
      });
      signal.addEventListener('abort', resume, { once: true });
    });
  }
}

export async function recordAudio(
  signal: AbortSignal,
  sample: (status: RecorderState, elapsed: number) => Decision,
  onStart?: () => void,
  options?: { permissionChecked?: boolean },
) {
  if (!options?.permissionChecked) await ensureRecordingPermission(signal);
  if (signal.aborted) return;

  await setAudioModeAsync({ ...foregroundAudio, allowsRecording: true });
  if (signal.aborted) return;
  // Pass the SDK preset through prepareToRecordAsync so Expo flattens the platform-specific options.
  const nativeAudio = AudioModule;
  const recorder = new nativeAudio.AudioRecorder(recordingOptions);
  let file: File | undefined;
  try {
    await recorder.prepareToRecordAsync(recordingOptions);
    if (recorder.uri) file = new File(recorder.uri);
    if (signal.aborted) return;
    recorder.record();
    onStart?.();
    const started = Date.now();
    const decision = await new Promise<Decision>((resolve, reject) => {
      const abort = () => finish('discard');
      const finish = (next: Decision, error?: unknown) => {
        clearInterval(timer);
        signal.removeEventListener('abort', abort);
        if (error) reject(error);
        else resolve(next);
      };
      const timer = setInterval(() => {
        try {
          const status = recorder.getStatus();
          if (status.fileSize > maxAudio) throw new VoiceError('tooLarge');
          if (!status.isRecording || status.mediaServicesDidReset) throw new VoiceError('failed');
          const next = sample(status, Date.now() - started);
          if (next) finish(next);
        } catch (error) {
          finish(undefined, error);
        }
      }, 50);
      signal.addEventListener('abort', abort, { once: true });
      if (signal.aborted) abort();
    });
    await recorder.stop();
    if (decision !== 'submit' || signal.aborted) return;
    if (!file?.size) throw new VoiceError('empty');
    if (file.size > maxAudio) throw new VoiceError('tooLarge');
    return await file.bytes();
  } finally {
    if (recorder.isRecording) await recorder.stop().catch(() => undefined);
    recorder.release();
    if (file?.exists) file.delete();
  }
}

let stopPlayer: (() => void) | undefined;
const PAUSE_GRACE_MS = 2_500;

export async function playSource(source: AudioSource, signal: AbortSignal, onPlaying?: () => void) {
  await setAudioModeAsync({ ...foregroundAudio, allowsRecording: false });
  if (signal.aborted) return;
  stopPlayer?.();

  const player = createAudioPlayer(source);
  try {
    await new Promise<void>((resolve, reject) => {
      let startedPlaying = false;
      let pauseTimer: ReturnType<typeof setTimeout> | undefined;
      const clearPause = () => {
        if (!pauseTimer) return;
        clearTimeout(pauseTimer);
        pauseTimer = undefined;
      };
      const stop = () => {
        player.pause();
        finish();
      };
      const finish = (error?: unknown) => {
        clearPause();
        subscription.remove();
        signal.removeEventListener('abort', stop);
        if (stopPlayer === stop) stopPlayer = undefined;
        if (error) reject(error);
        else resolve();
      };
      const subscription = player.addListener('playbackStatusUpdate', (status) => {
        if (status.error) finish(new VoiceError('failed'));
        else if (status.didJustFinish) finish();
        else if (status.playing) {
          clearPause();
          startedPlaying = true;
          onPlaying?.();
        } else if (startedPlaying && !status.isBuffering && !pauseTimer) {
          pauseTimer = setTimeout(() => finish(new VoiceError('failed')), PAUSE_GRACE_MS);
        }
      });
      signal.addEventListener('abort', stop, { once: true });
      stopPlayer = stop;
      try {
        player.play();
      } catch (error) {
        finish(error);
      }
    });
  } finally {
    player.remove();
  }
}

export async function playMp3(bytes: Uint8Array, signal: AbortSignal, onPlaying?: () => void) {
  if (signal.aborted) return;
  const file = new File(Paths.cache, `wappi-${randomUUID()}.mp3`);
  try {
    file.create();
    await file.write(bytes);
    await playSource(file.uri, signal, onPlaying);
  } finally {
    if (file.exists) file.delete();
  }
}
