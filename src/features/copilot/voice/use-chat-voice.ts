import { useCallback, useRef, useState } from 'react';
import { Keyboard } from 'react-native';

import { transcribe } from '@/features/copilot/api';
import { plainText } from '@/features/copilot/chat/text';
import { useVoiceTask } from '@/features/copilot/voice/use-voice-task';
import {
  selectCopilotActiveId,
  selectCopilotDraft,
  useCopilotThreadStore,
} from '@/stores/copilot-thread-store';

import { createAnswerPlayback } from './answer-playback';
import { recordAudio } from './audio';
import { VoiceError, type VoiceIssue } from './voice-errors';

export function useChatVoice(
  homeId: string,
  lang: 'en' | 'vi',
  setDraft: (value: string) => void,
  requestConsent: (accept: () => void) => void,
) {
  const { run: runVoice, stop: stopVoice } = useVoiceTask();
  const [voiceError, setVoiceError] = useState<VoiceIssue>();
  const [recording, setRecording] = useState<'starting' | 'recording' | 'transcribing'>();
  const [seconds, setSeconds] = useState(0);
  const [reading, setReading] = useState<string>();
  const recordingSubmitted = useRef(false);
  function startRecording() {
    Keyboard.dismiss();
    setVoiceError(undefined);
    setReading(undefined);
    setRecording('starting');
    setSeconds(0);
    recordingSubmitted.current = false;
    void runVoice(
      async (signal) => {
        const audio = await recordAudio(
          signal,
          (_status, elapsed) => {
            setSeconds(Math.floor(elapsed / 1000));
            if (recordingSubmitted.current) return 'submit';
          },
          () => setRecording('recording'),
        );
        if (!audio || signal.aborted) return;
        setRecording('transcribing');
        const text = await transcribe(audio, lang, signal);
        if (signal.aborted) return;
        if (!text) throw new VoiceError('empty');
        // Dictation adds to what is already typed, like the web composer.
        const threadState = useCopilotThreadStore.getState();
        const typed = selectCopilotDraft(
          homeId,
          selectCopilotActiveId(homeId)(threadState),
        )(threadState).trim();
        const next = typed ? `${typed} ${text}` : text;
        if (next.length > 2000) throw new VoiceError('questionTooLong');
        setDraft(next);
      },
      (issue) => {
        if (issue === 'consent') requestConsent(startRecording);
        else setVoiceError(issue);
      },
      () => setRecording(undefined),
    );
  }

  const startReading = useCallback(
    function readMessage(messageId: string, text: string) {
      setVoiceError(undefined);
      setReading(messageId);
      void runVoice(
        async (signal) => {
          // Speak the answer a sentence at a time, so the first words play before the whole file is made.
          const speech = new AbortController();
          const stopSpeech = () => speech.abort();
          signal.addEventListener('abort', stopSpeech, { once: true });
          const playback = createAnswerPlayback(lang, speech);
          try {
            playback.feed(plainText(text));
            await playback.end();
          } finally {
            signal.removeEventListener('abort', stopSpeech);
          }
          if (!playback.hasPlayed() && !signal.aborted) {
            await playback.playFull(messageId, signal);
          }
        },
        (issue) => {
          if (issue === 'consent') {
            requestConsent(() => readMessage(messageId, text));
          } else setVoiceError(issue);
        },
        () => setReading(undefined),
      );
    },
    [lang, runVoice, requestConsent],
  );

  function submitRecording() {
    recordingSubmitted.current = true;
  }

  return {
    voiceError,
    setVoiceError,
    recording,
    seconds,
    reading,
    startReading,
    startRecording,
    stopVoice,
    submitRecording,
  };
}
