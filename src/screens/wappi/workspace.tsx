import { FlashList, type FlashListRef, type ListRenderItem } from '@shopify/flash-list';
import { onlineManager, useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useCallback, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, KeyboardAvoidingView, Linking, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Banner } from '@/components/banner';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { RoundIconButton } from '@/components/round-icon-button';
import { Heading } from '@/components/ui/heading';
import { ErrorState } from '@/components/states/error-state';
import { LoadingState } from '@/components/states/loading-state';
import { OfflineState } from '@/components/states/offline-state';
import { Button, ButtonIcon, ButtonText } from '@/components/ui/button';
import { AddIcon, ArrowUpIcon, ClockIcon, CloseIcon, Icon } from '@/components/ui/icon';
import { Input, InputField } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { watchesQuery } from '@/features/alerts/queries';
import { useScreenFocused } from '@/hooks/use-screen-focused';
import { isWatched } from '@/features/alerts/schemas';
import { readAnswer, transcribe } from '@/features/copilot/api';
import { playMp3, recordAudio } from '@/features/copilot/audio';
import { RecordingBar } from '@/features/copilot/components/recording-bar';
import { VoiceIcon } from '@/features/copilot/components/voice-icon';
import { WappiAvatar } from '@/features/copilot/components/wappi-avatar';
import { useChat } from '@/features/copilot/hooks/use-chat';
import { useConversationActions } from '@/features/copilot/hooks/use-conversation-actions';
import { useVoiceTask } from '@/features/copilot/hooks/use-voice-task';
import { hasPersonalData } from '@/features/copilot/privacy';
import { conversationsQuery } from '@/features/copilot/queries';
import { suggestions } from '@/features/copilot/replies';
import type { AssistantMessage, Conversation, Message, Rating } from '@/features/copilot/schemas';
import { VoiceError, type VoiceIssue } from '@/features/copilot/voice-errors';
import { widgetHref } from '@/features/copilot/widget-links';
import type { Home } from '@/features/household/schemas';
import { consentsQuery } from '@/features/privacy/queries';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';

import { AnswerCard, ChatBubble, type AnswerSheet } from './chat-thread';
import { ConsentSheet } from './consent-sheet';
import { ConversationSheet, WappiSheet } from './conversation-sheet';
import { FeedbackSheet } from './feedback-sheet';

type Sheet =
  | { kind: 'history' }
  | { kind: 'consent'; accept: () => void }
  | { kind: AnswerSheet; answer: AssistantMessage };

const messageKey = (message: Message) => message.id;
const messageType = (message: Message) => message.role;
const maintainPosition = { autoscrollToBottomThreshold: 0.15, startRenderingFromBottom: true };
const subscribeOnline = (notify: () => void) => onlineManager.subscribe(notify);
const isOnline = () => onlineManager.isOnline();

export function WappiWorkspace({ home }: { home: Home }) {
  const focused = useScreenFocused();
  const { t, i18n } = useTranslation();
  const [id, setId] = useState<string | null>(null);
  const [listKey, setListKey] = useState(0);
  const chat = useChat(home.id, id, setId);
  const actions = useConversationActions(home.id);
  const [draft, setDraft] = useState('');
  const [sheet, setSheet] = useState<Sheet>();
  const [deleteTarget, setDeleteTarget] = useState<Conversation | 'all'>();
  const history = useQuery({
    ...conversationsQuery(home.id),
    enabled: sheet?.kind === 'history' || Boolean(deleteTarget),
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
  const consents = useQuery(consentsQuery());
  const { run: runVoice, stop: stopVoice } = useVoiceTask();
  const [voiceError, setVoiceError] = useState<VoiceIssue>();
  const [recording, setRecording] = useState<'starting' | 'recording' | 'transcribing'>();
  const [seconds, setSeconds] = useState(0);
  const [reading, setReading] = useState<string>();
  const recordingSubmitted = useRef(false);
  const wappiGranted = consents.data?.some(
    (consent) => consent.purpose === 'wappi' && consent.granted,
  );
  const scroll = useRef<FlashListRef<Message>>(null);
  const tabBarInset = useTabBarInset();
  const { top } = useSafeAreaInsets();
  const online = useSyncExternalStore(subscribeOnline, isOnline);
  const lang = i18n.resolvedLanguage === 'vi' ? 'vi' : 'en';
  const privateDraft = hasPersonalData(draft);
  const cannotSend =
    !online ||
    consents.isPending ||
    chat.isReplying ||
    Boolean(recording) ||
    (id !== null && chat.messages.length === 0 && !chat.detail.data);
  const close = () => setSheet(undefined);

  const show = useCallback((next: Sheet) => {
    Keyboard.dismiss();
    setSheet(next);
  }, []);

  function openThread(next: string | null) {
    if (next !== id || next === null) {
      stopVoice();
      setVoiceError(undefined);
      chat.clear();
      setId(next);
      setListKey((key) => key + 1);
      setDraft('');
    }
    close();
  }

  function send(question: string, retry: boolean) {
    void chat.send(question, lang, retry);
    setDraft('');
    void scroll.current?.scrollToEnd({ animated: false });
  }

  async function sendQuestion(value: string, retry = false, renewConsent = false) {
    const question = value.trim();
    if (!question || question.length > 2000 || cannotSend) return;
    if (hasPersonalData(question)) {
      setDraft(question);
      return;
    }
    if (renewConsent || (consents.isError && !consents.data)) {
      const current = await consents.refetch();
      if (current.isError) return;
      if (current.data?.some((consent) => consent.purpose === 'wappi' && consent.granted)) {
        send(question, retry);
        return;
      }
    } else if (wappiGranted) {
      send(question, retry);
      return;
    }
    show({ kind: 'consent', accept: () => send(question, retry) });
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
        if (text.length > 2000) throw new VoiceError('questionTooLong');
        setDraft(text);
      },
      (issue) => {
        if (issue === 'consent') show({ kind: 'consent', accept: startRecording });
        else setVoiceError(issue);
      },
      () => setRecording(undefined),
    );
  }

  const startReading = useCallback(
    function readMessage(messageId: string) {
      setVoiceError(undefined);
      setReading(messageId);
      void runVoice(
        async (signal) => playMp3(await readAnswer(messageId, lang, signal), signal),
        (issue) => {
          if (issue === 'consent') {
            show({ kind: 'consent', accept: () => readMessage(messageId) });
          } else setVoiceError(issue);
        },
        () => setReading(undefined),
      );
    },
    [lang, runVoice, show],
  );

  const toggleReading = useCallback(
    (messageId: string) => {
      if (reading === messageId) stopVoice();
      else startVoice(() => startReading(messageId));
    },
    [reading, startReading, startVoice, stopVoice],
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

  const renderItem: ListRenderItem<Message> = ({ item, index }) => (
    <View className="px-4 pb-2">
      {item.role === 'user' ? (
        <ChatBubble message={item} />
      ) : (
        <AnswerCard
          message={item}
          last={focused && index === chat.messages.length - 1}
          open={openAnswer}
          feedback={rate}
          retry={
            index === chat.messages.length - 1 && chat.failedQuestion && online
              ? () =>
                  void sendQuestion(
                    chat.failedQuestion ?? '',
                    true,
                    item.error === 'consent_required',
                  )
              : undefined
          }
          followUp={
            index === chat.messages.length - 1 && !cannotSend
              ? (text) => void sendQuestion(text)
              : undefined
          }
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

  return (
    <KeyboardAvoidingView testID="wappi-screen" behavior="padding" className="bg-background flex-1">
      <View className="px-4">
        <View
          className="flex-row items-center justify-between gap-2 pb-2"
          style={{ paddingTop: top }}
        >
          <RoundIconButton
            accessibilityLabel={t('wappi.history.title')}
            disabled={chat.isReplying}
            onPress={() => {
              actions.edit.reset();
              actions.remove.reset();
              show({ kind: 'history' });
            }}
          >
            <Icon as={ClockIcon} size="lg" />
          </RoundIconButton>
          <Heading size="lg" accessibilityRole="header">
            {t('tabs.wappi')}
          </Heading>
          <View className="flex-row gap-2">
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
        {chat.detail.isError && chat.messages.length > 0 ? (
          <Banner tone="error">{t('wappi.errors.history')}</Banner>
        ) : null}
        {hasWatch && watches.isError ? (
          <Banner tone="error">{t('wappi.errors.watches')}</Banner>
        ) : null}
        {consents.isError && !consents.data ? (
          <Banner tone="error">{t('wappi.errors.consent')}</Banner>
        ) : null}
        {actions.rate.isError && sheet?.kind !== 'feedback' ? (
          <Banner tone="error">{t('wappi.errors.write')}</Banner>
        ) : null}
      </View>
      <View className="flex-1">
        {id !== null && chat.messages.length === 0 && chat.detail.isPending ? (
          chat.detail.fetchStatus === 'paused' ? (
            <OfflineState />
          ) : (
            <LoadingState />
          )
        ) : id !== null && chat.messages.length === 0 && chat.detail.isError ? (
          <ErrorState error={chat.detail.error} onRetry={() => void chat.detail.refetch()} />
        ) : chat.messages.length === 0 ? (
          <View className="flex-1 items-center justify-center gap-2 px-4">
            <WappiAvatar state="playful" size={144} live={focused} />
            <Text accessibilityRole="header" className="text-center font-serif text-3xl">
              {t('wappi.greeting')}
            </Text>
          </View>
        ) : (
          <FlashList
            key={listKey}
            ref={scroll}
            data={chat.messages}
            keyExtractor={messageKey}
            getItemType={messageType}
            renderItem={renderItem}
            maintainVisibleContentPosition={maintainPosition}
            keyboardShouldPersistTaps="handled"
          />
        )}
      </View>

      <View className="gap-1 pb-2" style={{ marginBottom: tabBarInset }}>
        {voiceError ? (
          <View className="px-4">
            <Banner tone="error">{t(`wappi.voice.errors.${voiceError}`)}</Banner>
          </View>
        ) : null}
        {privateDraft ? (
          <View className="px-4">
            <Banner tone="warning">{t('wappi.privacy.blocked')}</Banner>
          </View>
        ) : null}
        {chat.messages.length === 0 ? (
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
          <View className="flex-row items-center gap-2 px-4">
            <View className="flex-1">
              <Input isDisabled={!online}>
                <InputField
                  aria-label={t('wappi.composer')}
                  placeholder={t('wappi.composer')}
                  value={draft}
                  onChangeText={setDraft}
                  maxLength={2000}
                  returnKeyType="send"
                  onSubmitEditing={() => void sendQuestion(draft)}
                />
              </Input>
            </View>
            {chat.isReplying ? (
              <Button size="icon" accessibilityLabel={t('wappi.stop')} onPress={chat.stop}>
                <ButtonIcon as={CloseIcon} />
              </Button>
            ) : !draft.trim() ? (
              <Button
                size="icon"
                accessibilityLabel={t('wappi.voice.record')}
                isDisabled={cannotSend}
                onPress={() => startVoice(startRecording)}
              >
                <VoiceIcon action="record" variant="primary" />
              </Button>
            ) : (
              <Button
                size="icon"
                accessibilityLabel={t('wappi.send')}
                isDisabled={!draft.trim() || privateDraft || cannotSend}
                onPress={() => void sendQuestion(draft)}
              >
                <ButtonIcon as={ArrowUpIcon} />
              </Button>
            )}
          </View>
        )}
      </View>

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
          edit={{
            rename: (id, title, onSuccess) =>
              actions.edit.mutate({ id, patch: { title } }, { onSuccess }),
            pin: (id, pinned) => actions.edit.mutate({ id, patch: { pinned } }),
            remove: (target) => {
              close();
              setDeleteTarget(target);
            },
          }}
        />
      ) : null}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={t(deleteTarget === 'all' ? 'wappi.history.deleteAll' : 'wappi.history.delete')}
        body={t(
          deleteTarget === 'all' ? 'wappi.history.deleteAllBody' : 'wappi.history.deleteBody',
        )}
        confirmLabel={t('wappi.history.confirmDelete')}
        cancelLabel={t('wappi.cancel')}
        tone="danger"
        busy={actions.remove.isPending}
        onCancel={() => {
          setDeleteTarget(undefined);
          show({ kind: 'history' });
        }}
        onConfirm={() => {
          if (!deleteTarget) return;
          const target = deleteTarget === 'all' ? undefined : deleteTarget.id;
          actions.remove.mutate(target, {
            onSuccess: () => {
              if (target === undefined || target === id) openThread(null);
              setDeleteTarget(undefined);
              show({ kind: 'history' });
            },
            onError: () => {
              setDeleteTarget(undefined);
              show({ kind: 'history' });
            },
          });
        }}
      />
      {sheet?.kind === 'consent' ? (
        <ConsentSheet online={online} close={close} accept={sheet.accept} />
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
    </KeyboardAvoidingView>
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
      {kind === 'sql' ? (
        <Text className="font-mono" selectable>
          {reply?.sql}
        </Text>
      ) : null}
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
