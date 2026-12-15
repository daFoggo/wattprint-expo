import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';

import { streamChat, transcribe } from '@/features/copilot/api';
import { answerState } from '@/features/copilot/chat/moods';
import { redactPersonalData } from '@/features/copilot/chat/privacy';
import { applyEvent } from '@/features/copilot/chat/stream';
import { copilotKeys } from '@/features/copilot/queries';
import type { AssistantMessage } from '@/features/copilot/schemas';
import { recordAudio } from '@/features/copilot/voice/audio';
import { speechEnd } from '@/features/copilot/voice/live-speech';
import { useVoiceTask } from '@/features/copilot/voice/use-voice-task';
import { VoiceError, type VoiceIssue } from '@/features/copilot/voice/voice-errors';
import { selectCopilotActiveId, useCopilotThreadStore } from '@/stores/copilot-thread-store';

import { createAnswerPlayback } from './answer-playback';

export type VoicePhase = 'idle' | 'starting' | 'listening' | 'thinking' | 'speaking';

const emptyAnswer: AssistantMessage = {
  role: 'assistant',
  id: '',
  phase: 'thinking',
  text: '',
  steps: [],
  feedback: null,
};

export function useVoiceSession(
  homeId: string,
  initialId: string | undefined,
  lang: 'en' | 'vi',
  requestConsent: () => void,
) {
  const client = useQueryClient();
  const voice = useVoiceTask();
  const [phase, setPhase] = useState<VoicePhase>('idle');
  const [line, setLine] = useState('');
  const [waiting, setWaiting] = useState(false);
  const [issue, setIssue] = useState<VoiceIssue>();
  const [mood, setMood] = useState<string>();
  // The same open chat as the text screen: a turn started here shows there on return.
  const conversation = useRef(
    initialId ?? selectCopilotActiveId(homeId)(useCopilotThreadStore.getState()),
  );
  const submitNow = useRef(false);
  const speaking = useRef<AbortController | null>(null);
  const interrupted = useRef(false);

  async function speakTurn(question: string, signal: AbortSignal) {
    const speech = new AbortController();
    interrupted.current = false;
    speaking.current = speech;
    const stopSpeech = () => speech.abort();
    signal.addEventListener('abort', stopSpeech, { once: true });
    const playback = createAnswerPlayback(lang, speech, () => setPhase('speaking'));
    let text = '';
    let messageId: string | undefined;
    let answer = emptyAnswer;
    try {
      const events = await streamChat(question, conversation.current, lang, signal);
      for await (const event of events) {
        if (signal.aborted) return;
        answer = applyEvent(answer, event);
        setMood(event.event === 'done' ? 'happy' : answerState(answer));
        switch (event.event) {
          case 'meta':
            if (conversation.current === null) {
              useCopilotThreadStore.getState().assignNewThread(homeId, event.data.conversationId);
            }
            conversation.current = event.data.conversationId;
            break;
          case 'token':
            text += event.data.text;
            setLine(text);
            playback.feed(text);
            break;
          case 'done':
            messageId = event.data.messageId;
            if (conversation.current) {
              void client.invalidateQueries({ queryKey: copilotKeys.conversations(homeId) });
              void client.invalidateQueries({
                queryKey: copilotKeys.thread(homeId, conversation.current),
              });
            }
            setLine(event.data.reply.text);
            // The saved reply can differ from the tokens. Keep the offsets into the spoken stream.
            if (!text) playback.feed(event.data.reply.text);
            break;
          case 'error':
            throw new VoiceError(event.data.code === 'consent_required' ? 'consent' : 'failed');
        }
      }
      await playback.end();
      // Interrupt stops only the speech: the next turn starts listening. A failed part also aborts `speech`
      // (the queue gives up), but that is not an interrupt: the whole answer still plays, and Interrupt cuts it.
      if (!playback.hasPlayed() && messageId && !signal.aborted && !interrupted.current) {
        const whole = new AbortController();
        speaking.current = whole;
        const stopWhole = () => whole.abort();
        signal.addEventListener('abort', stopWhole, { once: true });
        try {
          await playback.playFull(messageId, whole.signal);
        } finally {
          signal.removeEventListener('abort', stopWhole);
        }
      }
    } finally {
      stopSpeech();
      signal.removeEventListener('abort', stopSpeech);
      speaking.current = null;
    }
  }

  function listen() {
    setIssue(undefined);
    setLine('');
    setWaiting(false);
    void voice.run(
      async (signal) => {
        while (!signal.aborted) {
          setPhase('starting');
          setMood(undefined);
          submitNow.current = false;
          let lastSpeechAt: number | undefined;
          const audio = await recordAudio(
            signal,
            (status, elapsed) => {
              // Expo meters peak dBFS on Android. Calibrate on the device if ambient noise keeps a turn open.
              if ((status.metering ?? -Infinity) >= -42) lastSpeechAt = elapsed;
              if (submitNow.current) return 'submit';
              return speechEnd(elapsed, lastSpeechAt);
            },
            () => setPhase('listening'),
          );
          if (signal.aborted) return;
          if (!audio) {
            setWaiting(true);
            return;
          }
          setPhase('thinking');
          const question = await transcribe(audio, lang, signal);
          if (signal.aborted) return;
          if (!question) throw new VoiceError('empty');
          if (question.length > 2000) throw new VoiceError('questionTooLong');
          // Like the web, a spoken question goes on with its personal details masked.
          const masked = redactPersonalData(question, lang);
          setLine(masked);
          setMood(answerState({ ...emptyAnswer, phase: 'thinking' }));
          await speakTurn(masked, signal);
        }
      },
      (issue) => {
        if (issue === 'consent') requestConsent();
        else setIssue(issue);
      },
      () => setPhase('idle'),
    );
  }

  function submit() {
    submitNow.current = true;
  }

  function interrupt() {
    interrupted.current = true;
    speaking.current?.abort();
  }

  return { phase, line, issue, waiting, mood, listen, submit, interrupt, stop: voice.stop };
}
