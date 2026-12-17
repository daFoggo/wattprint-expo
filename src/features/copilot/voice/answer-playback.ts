import { readAnswer, speakPart } from '@/features/copilot/api';

import { playMp3 } from './audio';
import { createSpeechQueue } from './live-speech';

export function createAnswerPlayback(
  lang: 'en' | 'vi',
  speech: AbortController,
  onPlaying?: (chunk?: string) => void,
) {
  let played = false;
  const started = (chunk?: string) => {
    played = true;
    onPlaying?.(chunk);
  };
  const queue = createSpeechQueue(
    (text, signal) => speakPart(text, lang, signal),
    (bytes, signal, chunk) => playMp3(bytes, signal, () => started(chunk)),
    speech,
  );
  return {
    ...queue,
    hasPlayed: () => played,
    async playFull(messageId: string, signal: AbortSignal) {
      await playMp3(await readAnswer(messageId, lang, signal), signal, () => started(undefined));
    },
  };
}
