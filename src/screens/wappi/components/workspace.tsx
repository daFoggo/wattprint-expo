import { FlashList, type FlashListRef, type ListRenderItem } from '@shopify/flash-list';
import { onlineManager, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, Linking, Platform, ScrollView, View } from 'react-native';
import {
  KeyboardChatScrollView,
  KeyboardStickyView,
  useReanimatedKeyboardAnimation,
} from 'react-native-keyboard-controller';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Banner } from '@/components/shared/banner';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { RoundIconButton } from '@/components/shared/round-icon-button';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { OfflineState } from '@/components/states/offline-state';
import { Button, ButtonText } from '@/components/ui/button';
import { Heading } from '@/components/ui/heading';
import { AddIcon, ClockIcon, Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { alertsKeys, watchesQuery } from '@/features/alerts/queries';
import { isWatched } from '@/features/alerts/schemas';
import { copilotThreads } from '@/stores/copilot-thread-store';
import { readAnswer, speakPart, transcribe } from '@/features/copilot/api';
import { playMp3, recordAudio } from '@/features/copilot/audio';
import { RecordingBar } from '@/features/copilot/components/recording-bar';
import { VoiceIcon } from '@/features/copilot/components/voice-icon';
import { WappiAvatar } from '@/features/copilot/components/wappi-avatar';
import { useChat } from '@/features/copilot/hooks/use-chat';
import { useConversationActions } from '@/features/copilot/hooks/use-conversation-actions';
import { useVoiceTask } from '@/features/copilot/hooks/use-voice-task';
import { createSpeechQueue } from '@/features/copilot/live-speech';
import { conversationsQuery } from '@/features/copilot/queries';
import { suggestions } from '@/features/copilot/replies';
import type { AssistantMessage, Conversation, Message, Rating } from '@/features/copilot/schemas';
import { plainText } from '@/features/copilot/text';
import { VoiceError, type VoiceIssue } from '@/features/copilot/voice-errors';
import { widgetHref } from '@/features/copilot/widget-links';
import type { Home } from '@/features/household/schemas';
import { consentsQuery } from '@/features/privacy/queries';
import type { Consent } from '@/features/privacy/schemas';
import { useScreenFocused } from '@/hooks/use-screen-focused';
import { TAB_BAR_HEIGHT, tabBarBottom } from '@/hooks/use-tab-bar-inset';

import { AnswerCard, ChatBubble, type AnswerSheet, ThreadSkeleton } from './chat-thread';
import { Composer } from './composer';
import { ConsentSheet } from './consent-sheet';
import { ConversationSheet, WappiSheet } from './conversation-sheet';
import { FeedbackSheet } from './feedback-sheet';
import { JumpToLatest } from './jump-to-latest';

type Sheet =
  | { kind: 'history' }
  | { kind: 'consent'; accept: () => void }
  | { kind: AnswerSheet; answer: AssistantMessage };

// Position keys: a local question takes its server ID after the reply, and a new key would lose the scroll anchor.
const messageKey = (message: Message, index: number) => `${message.role}-${index}`;
const messageType = (message: Message) => message.role;
const subscribeOnline = (notify: () => void) => onlineManager.subscribe(notify);
const isOnline = () => onlineManager.isOnline();
const WATCH_TOOLS = new Set(['create_watch', 'cancel_watch']);

export function WappiWorkspace({ home }: { home: Home }) {
  const focused = useScreenFocused();
  const { t, i18n } = useTranslation();
  const client = useQueryClient();
  // Shared with the hands-free screen; drafts are kept per chat (the new chat under '').
  const id = useSyncExternalStore(copilotThreads.subscribe, () =>
    copilotThreads.getActive(home.id),
  );
  const draft = useSyncExternalStore(copilotThreads.subscribe, () =>
    copilotThreads.getDraft(home.id, id),
  );
  const setDraft = useCallback(
    (value: string) => copilotThreads.setDraft(home.id, copilotThreads.getActive(home.id), value),
    [home.id],
  );
  const adopted = useRef(id);
  const [listKey, setListKey] = useState(0);
  const consents = useQuery(consentsQuery());
  const wappiGranted = consents.data?.some(
    (consent) => consent.purpose === 'wappi' && consent.granted,
  );
  const consent = consents.data
    ? wappiGranted
      ? 'granted'
      : 'required'
    : consents.isError
      ? 'unread'
      : 'pending';
  const [consentDismissed, setConsentDismissed] = useState(false);
  const adopt = useCallback(
    (next: string) => {
      adopted.current = next;
      copilotThreads.assignNewThread(home.id, next);
    },
    [home.id],
  );
  const chat = useChat(
    home.id,
    id,
    adopt,
    {
      consentRequired: () => {
        // The backend says consent was withdrawn: show the invitation instead of the chat.
        client.setQueryData<Consent[]>(consentsQuery().queryKey, (all) =>
          all?.map((row) => (row.purpose === 'wappi' ? { ...row, granted: false } : row)),
        );
        setConsentDismissed(false);
      },
      done: (answer) => {
        if (
          answer.steps.some((step) => WATCH_TOOLS.has(step.tool ?? '')) ||
          answer.reply?.widgets.some((widget) => widget.kind === 'watch')
        ) {
          void client.invalidateQueries({ queryKey: alertsKeys.watches(home.id) });
        }
      },
    },
    consent === 'granted',
  );
  const actions = useConversationActions(home.id);
  const [sheet, setSheet] = useState<Sheet>();
  const [deleteAll, setDeleteAll] = useState(false);
  const history = useQuery({
    ...conversationsQuery(home.id),
    enabled: sheet?.kind === 'history' || deleteAll,
  });
  const hasWatch = chat.messages.some(
    (message) =>
      message.role === 'assistant' &&
      message.reply?.widgets.some((widget) => widget.kind === 'watch'),
  );
  const watches = useQuery({ ...watchesQuery(home.id), enabled: hasWatch });
  const ended = useMemo(
    () => new Set(watches.data?.filter((watch) => !isWatched(watch)).map((watch) => watch.id)),
    [watches.data],
  );
  const { run: runVoice, stop: stopVoice } = useVoiceTask();
  const [voiceError, setVoiceError] = useState<VoiceIssue>();
  const [recording, setRecording] = useState<'starting' | 'recording' | 'transcribing'>();
  const [seconds, setSeconds] = useState(0);
  const [reading, setReading] = useState<string>();
  const recordingSubmitted = useRef(false);
  const scroll = useRef<FlashListRef<Message>>(null);
  const { top, bottom } = useSafeAreaInsets();
  // The floating tab bar's space (Android). Kept while the keyboard is up: the composer rides the keyboard by
  // the rest, so it moves with the keyboard frame by frame instead of jumping when the bar hides.
  const tabBarSpace = Platform.OS === 'ios' ? 0 : tabBarBottom(bottom) + TAB_BAR_HEIGHT + 16;
  // The chat list lifts itself; a screen without it (greeting, consent) shrinks above the raised composer.
  const keyboard = useReanimatedKeyboardAnimation();
  const listless = chat.messages.length === 0;
  const lifted = useAnimatedStyle(() => ({
    paddingBottom: listless ? Math.max(0, Math.abs(keyboard.height.value) - tabBarSpace) : 0,
  }));
  const online = useSyncExternalStore(subscribeOnline, isOnline);
  const lang = i18n.resolvedLanguage === 'vi' ? 'vi' : 'en';
  const cannotSend =
    !online ||
    consent !== 'granted' ||
    chat.isReplying ||
    Boolean(recording) ||
    (id !== null && chat.messages.length === 0 && !chat.detail.data);
  const close = () => setSheet(undefined);

  // Anchor a sent question at the top: blank space under it holds the place the reply grows into.
  const blankSpace = useSharedValue(0);
  const viewport = useRef(0);
  const contentHeight = useRef(0);
  // The sent question's row; its laid-out top is read from the list (rows above can shrink on send).
  const anchor = useRef<{ index: number; scrolled: boolean } | null>(null);
  const rowCount = useRef(0);
  useLayoutEffect(() => {
    rowCount.current = chat.messages.length;
  });
  const [atEnd, setAtEnd] = useState(true);
  const [unseen, setUnseen] = useState(false);
  const scrollProps = useMemo(
    () => ({
      keyboardLiftBehavior: 'whenAtEnd' as const,
      offset: tabBarSpace,
      blankSpace,
      onEndVisible: (visible: boolean) => {
        setAtEnd(visible);
        if (visible) setUnseen(false);
      },
    }),
    [tabBarSpace, blankSpace],
  );

  // Runs on content and list size changes: the first question mounts the list after the send.
  const fillBelow = useCallback(() => {
    const sent = anchor.current;
    // Until the question's row renders, the list still holds a stale layout at that index.
    if (!sent || sent.index >= rowCount.current) return;
    const top = scroll.current?.getLayout(sent.index)?.y;
    if (top === undefined) return;
    blankSpace.set(Math.max(0, viewport.current - (contentHeight.current - top)));
    if (!sent.scrolled) {
      sent.scrolled = true;
      scroll.current?.scrollToOffset({ offset: top, animated: true });
    }
  }, [blankSpace]);
  const onContentSizeChange = useCallback(
    (_: number, height: number) => {
      contentHeight.current = height;
      fillBelow();
    },
    [fillBelow],
  );

  // A chat opened elsewhere (history, hands-free) replaces this one; a chat this screen started keeps its rows.
  const { clear } = chat;
  useEffect(() => {
    if (adopted.current === id) return;
    adopted.current = id;
    clear();
    stopVoice();
    anchor.current = null;
    blankSpace.set(0);
    setListKey((key) => key + 1);
  }, [id, clear, stopVoice, blankSpace]);

  const show = useCallback((next: Sheet) => {
    Keyboard.dismiss();
    setSheet(next);
  }, []);

  function openThread(next: string | null) {
    stopVoice();
    setVoiceError(undefined);
    if (next === null && id === null) {
      clear();
      anchor.current = null;
      blankSpace.set(0);
      setListKey((key) => key + 1);
    }
    copilotThreads.setActive(home.id, next);
    close();
  }

  function send(question: string, retry: boolean, typed: boolean) {
    // A retry replaces the last turn's question; a new question goes after the last row.
    anchor.current = { index: chat.messages.length - (retry ? 2 : 0), scrolled: false };
    blankSpace.set(viewport.current);
    void chat.send(question, lang, retry);
    // A tapped suggestion leaves what the user was typing.
    if (typed) copilotThreads.clearDraft(home.id, id);
  }

  async function sendQuestion(value: string, retry = false, typed = false) {
    const question = value.trim();
    if (!question || question.length > 2000 || cannotSend) return;
    if (wappiGranted) send(question, retry, typed);
    else show({ kind: 'consent', accept: () => send(question, retry, typed) });
  }

  const startVoice = useCallback(
    (action: () => void) => {
      if (wappiGranted) action();
      else show({ kind: 'consent', accept: action });
    },
    [wappiGranted, show],
  );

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
        const typed = copilotThreads.getDraft(home.id, copilotThreads.getActive(home.id)).trim();
        const next = typed ? `${typed} ${text}` : text;
        if (next.length > 2000) throw new VoiceError('questionTooLong');
        setDraft(next);
      },
      (issue) => {
        if (issue === 'consent') show({ kind: 'consent', accept: startRecording });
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
          let played = false;
          const speech = new AbortController();
          const stopSpeech = () => speech.abort();
          signal.addEventListener('abort', stopSpeech, { once: true });
          try {
            const queue = createSpeechQueue(
              (part, partSignal) => speakPart(part, lang, partSignal),
              (bytes, playSignal) => playMp3(bytes, playSignal, () => (played = true)),
              speech,
            );
            queue.feed(plainText(text));
            await queue.end();
          } finally {
            signal.removeEventListener('abort', stopSpeech);
          }
          if (!played && !signal.aborted) {
            await playMp3(await readAnswer(messageId, lang, signal), signal);
          }
        },
        (issue) => {
          if (issue === 'consent') {
            show({ kind: 'consent', accept: () => readMessage(messageId, text) });
          } else setVoiceError(issue);
        },
        () => setReading(undefined),
      );
    },
    [lang, runVoice, show],
  );

  const messages = chat.messages;
  const toggleReading = useCallback(
    (messageId: string) => {
      const message = messages.find((row) => row.id === messageId);
      if (reading === messageId) stopVoice();
      else if (message) startVoice(() => startReading(messageId, message.text));
    },
    [messages, reading, startReading, startVoice, stopVoice],
  );

  const { mutate: submitRating, reset: resetRating } = actions.rate;
  const { updateRating } = chat;
  const rate = useCallback(
    (messageId: string, value: Rating, share = false) => {
      submitRating(
        { id: messageId, value, share },
        {
          onSuccess: () => {
            updateRating(messageId, value);
            if (value === 'down') setSheet(undefined);
          },
        },
      );
    },
    [submitRating, updateRating],
  );
  const openAnswer = useCallback(
    (kind: AnswerSheet, answer: AssistantMessage) => {
      if (kind === 'feedback') resetRating();
      Keyboard.dismiss();
      setSheet({ kind, answer });
    },
    [resetRating],
  );

  // Rows only change with their message: a fresh function here would rerender every card on each token.
  const latest = useRef({ sendQuestion, failedQuestion: chat.failedQuestion });
  useEffect(() => {
    latest.current = { sendQuestion, failedQuestion: chat.failedQuestion };
  });
  const retry = useCallback(
    () => void latest.current.sendQuestion(latest.current.failedQuestion ?? '', true),
    [],
  );
  const followUp = useCallback((text: string) => void latest.current.sendQuestion(text), []);
  const last = messages.length - 1;
  const lastId = messages.at(-1)?.id;
  const [wasReplying, setWasReplying] = useState(chat.isReplying);
  if (wasReplying !== chat.isReplying) {
    setWasReplying(chat.isReplying);
    // A reply that finished below the fold.
    if (!chat.isReplying && !atEnd) setUnseen(true);
  }

  const renderItem: ListRenderItem<Message> = ({ item, index }) => (
    <View className="px-4 pb-4">
      {item.role === 'user' ? (
        <ChatBubble message={item} enter={index >= last - 1 && chat.isReplying} />
      ) : (
        <AnswerCard
          message={item}
          live={index === last && chat.isReplying ? chat.live : undefined}
          last={focused && index === last}
          open={openAnswer}
          feedback={rate}
          retry={index === last && chat.failedQuestion && online ? retry : undefined}
          newTurn={chat.acceptedFailedQuestion}
          followUp={index === last && !cannotSend ? followUp : undefined}
          ended={ended}
          daily={home.detail === 'daily'}
          ratingPending={actions.rate.isPending || !online}
          reading={reading === item.id}
          read={
            item.phase === 'done' && item.text && online && !recording && !consents.isPending
              ? toggleReading
              : undefined
          }
        />
      )}
    </View>
  );

  const body =
    consent === 'pending' ? (
      <Greeting />
    ) : consent === 'unread' ? (
      <EmptyState
        title={t('wappi.consent.unread.title')}
        description={t('wappi.consent.unread.body')}
      >
        <Button variant="outline" onPress={() => void consents.refetch()}>
          <ButtonText>{t('wappi.consent.unread.retry')}</ButtonText>
        </Button>
      </EmptyState>
    ) : consent === 'required' ? (
      <EmptyState
        title={t('wappi.consent.required.title')}
        description={t('wappi.consent.required.description')}
      >
        <Button onPress={() => show({ kind: 'consent', accept: () => {} })}>
          <ButtonText>{t('wappi.consent.required.action')}</ButtonText>
        </Button>
      </EmptyState>
    ) : id !== null && messages.length === 0 && chat.detail.isPending ? (
      chat.detail.fetchStatus === 'paused' ? (
        <OfflineState />
      ) : (
        <ThreadSkeleton />
      )
    ) : id !== null && messages.length === 0 && chat.detail.isError ? (
      <ErrorState error={chat.detail.error} onRetry={() => void chat.detail.refetch()} />
    ) : messages.length === 0 ? (
      <Greeting />
    ) : (
      <View
        className="flex-1"
        onLayout={(event) => {
          viewport.current = event.nativeEvent.layout.height;
          fillBelow();
        }}
      >
        <FlashList
          key={listKey}
          ref={scroll}
          data={messages}
          extraData={lastId}
          keyExtractor={messageKey}
          getItemType={messageType}
          renderItem={renderItem}
          renderScrollComponent={KeyboardChatScrollView}
          overrideProps={scrollProps}
          onContentSizeChange={onContentSizeChange}
          // An opened chat starts at its last row (startRenderingFromBottom would pad short content and
          // hide the turn height); a list mounted by a first question is placed by the anchor instead.
          initialScrollIndex={messages.length && !chat.isReplying ? messages.length - 1 : undefined}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        />
        {!atEnd ? (
          <JumpToLatest
            state={chat.isReplying ? 'writing' : unseen ? 'new' : 'idle'}
            onPress={() => {
              setUnseen(false);
              void scroll.current?.scrollToEnd({ animated: true });
            }}
          />
        ) : null}
      </View>
    );

  return (
    <View testID="wappi-screen" className="bg-background flex-1">
      <View className="px-4">
        <View
          className="flex-row items-center justify-between gap-2 pb-2"
          style={{ paddingTop: top }}
        >
          <View className="flex-1 items-start">
            <RoundIconButton
              accessibilityLabel={t('wappi.history.title')}
              disabled={chat.isReplying || consent !== 'granted'}
              onPress={() => {
                actions.edit.reset();
                actions.remove.reset();
                show({ kind: 'history' });
              }}
            >
              <Icon as={ClockIcon} size="lg" />
            </RoundIconButton>
          </View>
          <Heading size="lg" accessibilityRole="header">
            {t('tabs.wappi')}
          </Heading>
          <View className="flex-1 flex-row justify-end gap-2">
            <RoundIconButton
              accessibilityLabel={t('wappi.voice.title')}
              onPress={() => {
                Keyboard.dismiss();
                stopVoice();
                if (chat.isReplying) chat.stop();
                router.push({
                  pathname: '/wappi/voice',
                  params: id ? { conversation: id, home: home.id } : {},
                });
              }}
            >
              <VoiceIcon action="mode" />
            </RoundIconButton>
            <RoundIconButton
              accessibilityLabel={t('wappi.new')}
              onPress={() => {
                if (chat.isReplying) chat.stop();
                openThread(null);
              }}
            >
              <Icon as={AddIcon} size="lg" />
            </RoundIconButton>
          </View>
        </View>
        {!online ? <Banner tone="info">{t('wappi.offline')}</Banner> : null}
        {chat.detail.isError && messages.length > 0 ? (
          <Banner tone="error">{t('wappi.errors.history')}</Banner>
        ) : null}
        {hasWatch && watches.isError ? (
          <Banner tone="error">{t('wappi.errors.watches')}</Banner>
        ) : null}
        {actions.rate.isError && sheet?.kind !== 'feedback' ? (
          <Banner tone="error">{t('wappi.errors.write')}</Banner>
        ) : null}
      </View>
      <Animated.View className="flex-1" style={lifted}>
        {body}
      </Animated.View>

      {consent === 'granted' ? (
        <KeyboardStickyView offset={{ closed: 0, opened: tabBarSpace }}>
          <View className="gap-2 bg-background pb-2 pt-2" style={{ marginBottom: tabBarSpace }}>
            {voiceError ? (
              <View className="px-4">
                <Banner tone="error">{t(`wappi.voice.errors.${voiceError}`)}</Banner>
              </View>
            ) : null}
            {messages.length === 0 ? (
              <ScrollView
                horizontal
                keyboardShouldPersistTaps="handled"
                showsHorizontalScrollIndicator={false}
                className="grow-0"
              >
                <View className="flex-row gap-2 px-4">
                  {suggestions.map((kind) => {
                    const question = t(`wappi.suggest.${kind}`);
                    return (
                      <Button
                        key={kind}
                        size="sm"
                        variant="outline"
                        isDisabled={cannotSend}
                        onPress={() => void sendQuestion(question)}
                      >
                        <ButtonText>{question}</ButtonText>
                      </Button>
                    );
                  })}
                </View>
              </ScrollView>
            ) : null}
            {recording ? (
              <RecordingBar
                stage={recording}
                seconds={seconds}
                cancel={stopVoice}
                submit={() => {
                  recordingSubmitted.current = true;
                }}
              />
            ) : (
              <Composer
                draft={draft}
                setDraft={setDraft}
                lang={lang}
                online={online}
                replying={chat.isReplying}
                cannotSend={cannotSend}
                send={(text) => void sendQuestion(text, false, true)}
                stop={chat.stop}
                record={() => startVoice(startRecording)}
              />
            )}
            {messages.length === 0 ? (
              <Text size="xs" className="px-4 text-center text-muted-foreground">
                {t('wappi.notice')}
              </Text>
            ) : null}
          </View>
        </KeyboardStickyView>
      ) : (
        <View style={{ height: tabBarSpace }} />
      )}

      {sheet?.kind === 'history' ? (
        <ConversationSheet
          conversations={history.data}
          loading={history.isLoading}
          paused={history.fetchStatus === 'paused'}
          error={history.error}
          reload={() => void history.refetch()}
          close={close}
          open={openThread}
          busy={actions.edit.isPending || actions.remove.isPending || !online}
          failed={actions.edit.isError || actions.remove.isError}
          deleting={actions.deleting}
          undo={actions.undo}
          edit={{
            rename: (target, title, onSuccess) =>
              actions.edit.mutate({ id: target, patch: { title } }, { onSuccess }),
            pin: (target, pinned) => actions.edit.mutate({ id: target, patch: { pinned } }),
            remove: (target: Conversation | 'all') => {
              if (target === 'all') {
                close();
                setDeleteAll(true);
                return;
              }
              // Wait for Undo, like the web; the open chat makes way for a new one at once.
              actions.deleteLater(target.id);
              if (target.id === id) copilotThreads.setActive(home.id, null);
            },
          }}
        />
      ) : null}
      <ConfirmDialog
        open={deleteAll}
        title={t('wappi.history.deleteAll')}
        body={t('wappi.history.deleteAllBody')}
        confirmLabel={t('wappi.history.confirmDelete')}
        cancelLabel={t('wappi.cancel')}
        tone="danger"
        busy={actions.remove.isPending}
        onCancel={() => {
          setDeleteAll(false);
          show({ kind: 'history' });
        }}
        onConfirm={() => {
          actions.remove.mutate(undefined, {
            onSuccess: () => {
              openThread(null);
              setDeleteAll(false);
              show({ kind: 'history' });
            },
            onError: () => {
              setDeleteAll(false);
              show({ kind: 'history' });
            },
          });
        }}
      />
      {sheet?.kind === 'consent' || (consent === 'required' && focused && !consentDismissed) ? (
        <ConsentSheet
          online={online}
          close={() => {
            setConsentDismissed(true);
            close();
          }}
          accept={sheet?.kind === 'consent' ? sheet.accept : () => {}}
        />
      ) : null}
      {sheet?.kind === 'feedback' ? (
        <FeedbackSheet
          close={close}
          pending={actions.rate.isPending || !online}
          failed={actions.rate.isError}
          submit={(share) => rate(sheet.answer.id, 'down', share)}
        />
      ) : null}
      {sheet && 'answer' in sheet && sheet.kind !== 'feedback' ? (
        <AnswerDetails kind={sheet.kind} answer={sheet.answer} close={close} />
      ) : null}
    </View>
  );
}

/** The new chat: the avatar over the greeting. Both ship with the app, so they never wait. */
export function Greeting() {
  const { t } = useTranslation();
  return (
    <View className="flex-1 items-center justify-center gap-2 px-4">
      <WappiAvatar state="playful" size={144} />
      <Text accessibilityRole="header" className="text-center text-3xl font-bold">
        {t('wappi.greeting')}
      </Text>
    </View>
  );
}

function AnswerDetails({
  kind,
  answer,
  close,
}: {
  kind: Exclude<AnswerSheet, 'feedback'>;
  answer: AssistantMessage;
  close: () => void;
}) {
  const { t, i18n } = useTranslation();
  const [failed, setFailed] = useState(false);
  const { reply } = answer;
  const title = {
    source: 'wappi.source.title',
    steps: 'wappi.steps.title',
    sql: 'wappi.sql',
    sent: 'wappi.sent.title',
  }[kind];
  const ids = (group: 'parties' | 'kinds', values: string[]) =>
    values
      .map((id) => {
        const key = `wappi.sent.${group}.${id.replace(/ (\w)/g, (_, letter: string) => letter.toUpperCase())}`;
        return i18n.exists(key)
          ? t(key)
          : group === 'parties'
            ? t('wappi.sent.parties.former')
            : id;
      })
      .join(', ');

  return (
    <WappiSheet title={t(title)} close={close}>
      {kind === 'steps'
        ? answer.steps.map((step, index) => (
            <View key={index}>
              <Text bold>{step.label}</Text>
              <Text selectable>{step.detail}</Text>
            </View>
          ))
        : null}
      {kind === 'source'
        ? reply?.sources.map(({ title, url }, index) => {
            const internal = widgetHref(url);
            const external = /^https?:\/\//i.test(url);
            return internal || external ? (
              <Button
                key={index}
                size="sm"
                variant="outline"
                onPress={() => {
                  if (internal) {
                    close();
                    router.push(internal);
                  } else void Linking.openURL(url).catch(() => setFailed(true));
                }}
              >
                <ButtonText>
                  {index + 1}. {title}
                </ButtonText>
              </Button>
            ) : (
              <Text key={index} selectable>
                {index + 1}. {title}
              </Text>
            );
          })
        : null}
      {failed ? <Banner tone="error">{t('wappi.errors.link')}</Banner> : null}
      {kind === 'sql' ? <Text selectable>{reply?.sql}</Text> : null}
      {kind === 'sent' && reply?.sent ? (
        <>
          {reply.sent.parties.length ? (
            <>
              <Text bold>{t('wappi.sent.to')}</Text>
              <Text>{ids('parties', reply.sent.parties)}</Text>
            </>
          ) : null}
          {reply.sent.data.length ? (
            <>
              <Text bold>{t('wappi.sent.data')}</Text>
              <Text>{ids('kinds', reply.sent.data)}</Text>
            </>
          ) : null}
          {reply.sent.detail ? (
            <>
              <Text bold>{t('wappi.sent.detail')}</Text>
              <Text>{t(`wappi.sent.levels.${reply.sent.detail}`)}</Text>
            </>
          ) : null}
        </>
      ) : null}
    </WappiSheet>
  );
}
