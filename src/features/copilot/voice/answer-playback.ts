import { readAnswer, speakPart } from '@/features/copilot/api';

import { playMp3 } from './audio';
import { createSpeechQueue } from './live-speech';

export function createAnswerPlayback(
  lang: 'en' | 'vi',
  speech: AbortController,
  onPlaying?: () => void,
) {
  let played = false;
  const started = () => {
    played = true;
    onPlaying?.();
  };
  const queue = createSpeechQueue(
    (text, signal) => speakPart(text, lang, signal),
    (bytes, signal) => playMp3(bytes, signal, started),
    speech,
  );
  return {
    ...queue,
    hasPlayed: () => played,
    async playFull(messageId: string, signal: AbortSignal) {
      await playMp3(await readAnswer(messageId, lang, signal), signal, started);
    },
  };
}
