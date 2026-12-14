import { onlineManager, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Banner } from '@/components/shared/banner';
import { DetailHeader } from '@/components/layout/detail-header';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { OfflineState } from '@/components/states/offline-state';
import { readAnswer, speakPart, streamChat, transcribe } from '@/features/copilot/api';
import { playMp3, recordAudio } from '@/features/copilot/audio';
import { VoiceMode, type VoicePhase } from '@/features/copilot/components/voice-mode';
import { useVoiceTask } from '@/features/copilot/hooks/use-voice-task';
import { createSpeechQueue, speechEnd } from '@/features/copilot/live-speech';
import { copilotThreads } from '@/stores/copilot-thread-store';
import { answerState } from '@/features/copilot/moods';
import { redactPersonalData } from '@/features/copilot/privacy';
import { copilotKeys } from '@/features/copilot/queries';
import type { AssistantMessage } from '@/features/copilot/schemas';
import { applyEvent } from '@/features/copilot/stream';
import { VoiceError, type VoiceIssue } from '@/features/copilot/voice-errors';
import { homeQuery } from '@/features/household/queries';
import { consentsQuery } from '@/features/privacy/queries';
import { useAuthStore } from '@/stores/auth-store';

import { ConsentSheet } from '@/screens/wappi/components/consent-sheet';

const emptyAnswer: AssistantMessage = {
  role: 'assistant',
  id: '',
  phase: 'thinking',
  text: '',
  steps: [],
  feedback: null,
};
const subscribeOnline = (notify: () => void) => onlineManager.subscribe(notify);
const noop = () => undefined;
const isOnline = () => onlineManager.isOnline();

export function WappiVoice() {
  const { t } = useTranslation();
  const home = useQuery(homeQuery());
  const user = useAuthStore((state) => state.user?.id);
  const params = useLocalSearchParams<{ home?: string; conversation?: string }>();
  const { bottom } = useSafeAreaInsets();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/wappi'));

  return (
    <View className="bg-background flex-1 px-4" style={{ paddingBottom: bottom }}>
      <DetailHeader
        backLabel={t('wappi.voice.back')}
        title={t('wappi.voice.title')}
        onBack={back}
      />
      {home.data ? (
        <VoiceConversation
          key={`${user ?? ''}:${home.data.id}:${home.data.detail}`}
          homeId={home.data.id}
          initialId={home.data.id === params.home ? params.conversation : undefined}
          back={back}
        />
      ) : home.data === null ? (
        <EmptyState title={t('wappi.noHome')} />
      ) : home.isError ? (
        <ErrorState error={home.error} onRetry={() => void home.refetch()} />
      ) : home.fetchStatus === 'paused' ? (
        <OfflineState />
      ) : (
        <VoiceMode
          phase="idle"
          line=""
          waiting={false}
          ready={false}
          start={noop}
          submit={noop}
          interrupt={noop}
          end={back}
        />
      )}
    </View>
  );
}

function VoiceConversation({
  homeId,
  initialId,
  back,
}: {
  homeId: string;
  initialId?: string;
  back: () => void;
}) {
  const { t, i18n } = useTranslation();
  const client = useQueryClient();
  const lang = i18n.resolvedLanguage === 'vi' ? 'vi' : 'en';
  const online = useSyncExternalStore(subscribeOnline, isOnline);
  const consents = useQuery(consentsQuery());
  const voice = useVoiceTask();
  const [phase, setPhase] = useState<VoicePhase>('idle');
  const [line, setLine] = useState('');
  const [waiting, setWaiting] = useState(false);
  const [issue, setIssue] = useState<VoiceIssue>();
  const [mood, setMood] = useState<string>();
  const [showConsent, setShowConsent] = useState(false);
  // The same open chat as the text screen: a turn started here shows there on return.
  const conversation = useRef(initialId ?? copilotThreads.getActive(homeId));
  const submitNow = useRef(false);
  const speaking = useRef<AbortController | null>(null);
  const interrupted = useRef(false);

  async function speakTurn(question: string, signal: AbortSignal) {
    const speech = new AbortController();
    interrupted.current = false;
    speaking.current = speech;
    const stopSpeech = () => speech.abort();
    signal.addEventListener('abort', stopSpeech, { once: true });
    let played = false;
    const onPlaying = () => {
      played = true;
      setPhase('speaking');
    };
    const queue = createSpeechQueue(
      (text, signal) => speakPart(text, lang, signal),
      (bytes, signal) => playMp3(bytes, signal, onPlaying),
      speech,
    );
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
              copilotThreads.assignNewThread(homeId, event.data.conversation_id);
            }
            conversation.current = event.data.conversation_id;
            break;
          case 'token':
            text += event.data.text;
            setLine(text);
            queue.feed(text);
            break;
          case 'done':
            messageId = event.data.message_id;
            if (conversation.current) {
              void client.invalidateQueries({ queryKey: copilotKeys.conversations(homeId) });
              void client.invalidateQueries({
                queryKey: copilotKeys.thread(homeId, conversation.current),
              });
            }
            setLine(event.data.reply.text);
            // The saved reply can differ from the tokens. Keep the offsets into the spoken stream.
            if (!text) queue.feed(event.data.reply.text);
            break;
          case 'error':
            throw new VoiceError(event.data.code === 'consent_required' ? 'consent' : 'failed');
        }
      }
      await queue.end();
      // Interrupt stops only the speech: the next turn starts listening. A failed part also aborts `speech`
      // (the queue gives up), but that is not an interrupt: the whole answer still plays, and Interrupt cuts it.
      if (!played && messageId && !signal.aborted && !interrupted.current) {
        const whole = new AbortController();
        speaking.current = whole;
        const stopWhole = () => whole.abort();
        signal.addEventListener('abort', stopWhole, { once: true });
        try {
          await playMp3(await readAnswer(messageId, lang, whole.signal), whole.signal, onPlaying);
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
        if (issue === 'consent') setShowConsent(true);
        else setIssue(issue);
      },
      () => setPhase('idle'),
    );
  }

  function start() {
    if (consents.data?.some((consent) => consent.purpose === 'wappi' && consent.granted)) listen();
    else setShowConsent(true);
  }

  return (
    <>
      {!online ? <Banner tone="info">{t('wappi.offline')}</Banner> : null}
      {consents.isError && !consents.data ? (
        <ErrorState error={consents.error} onRetry={() => void consents.refetch()} />
      ) : (
        <VoiceMode
          phase={phase}
          line={line}
          issue={issue}
          waiting={waiting}
          ready={online && !consents.isPending}
          mood={mood}
          start={start}
          submit={() => {
            submitNow.current = true;
          }}
          interrupt={() => {
            interrupted.current = true;
            speaking.current?.abort();
          }}
          end={() => {
            voice.stop();
            back();
          }}
        />
      )}
      {showConsent ? (
        <ConsentSheet online={online} close={() => setShowConsent(false)} accept={listen} />
      ) : null}
    </>
  );
}
