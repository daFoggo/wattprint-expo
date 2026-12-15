import { router, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, Platform, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useConversationActions } from '@/features/copilot/chat/use-conversation-actions';
import type { AssistantMessage, Rating } from '@/features/copilot/schemas';
import { useChatVoice } from '@/features/copilot/voice/use-chat-voice';
import type { Home } from '@/features/household/schemas';
import { useOnline } from '@/hooks/use-online';
import { TAB_BAR_HEIGHT, tabBarBottom } from '@/hooks/use-tab-bar-inset';
import { copilotThreads } from '@/stores/copilot-thread-store';
import { useChatScroll } from '@/screens/wappi/use-chat-scroll';
import { useWorkspaceChat } from '@/screens/wappi/use-workspace-chat';

import { type AnswerSheet } from './answer-card';
import { ChatList } from './chat-list';
import { Composer } from './composer';
import { Greeting } from './greeting';
import { RecordingBar } from './recording-bar';
import { WorkspaceBody } from './workspace-body';
import { WorkspaceComposer } from './workspace-composer';
import { WorkspaceHeader } from './workspace-header';
import { WorkspaceSheets, type WorkspaceSheet } from './workspace-sheets';

export function WappiWorkspace({ home }: { home: Home }) {
  const focused = useIsFocused();
  const { i18n } = useTranslation();
  const {
    id,
    draft,
    setDraft,
    adoptedRef,
    consents,
    consent,
    wappiGranted,
    consentDismissed,
    setConsentDismissed,
    chat,
    watchesError,
    ended,
  } = useWorkspaceChat(home);
  const actions = useConversationActions(home.id);
  const [sheet, setSheet] = useState<WorkspaceSheet>();
  const { top, bottom } = useSafeAreaInsets();
  // The floating tab bar's space (Android). Kept while the keyboard is up: the composer rides the keyboard by
  // the rest, so it moves with the keyboard frame by frame instead of jumping when the bar hides.
  const tabBarSpace = Platform.OS === 'ios' ? 0 : tabBarBottom(bottom) + TAB_BAR_HEIGHT + 16;
  const scroll = useChatScroll(chat.messages.length, chat.isReplying, tabBarSpace);
  const online = useOnline();
  const lang = i18n.resolvedLanguage === 'vi' ? 'vi' : 'en';
  const show = useCallback((next: WorkspaceSheet) => {
    Keyboard.dismiss();
    setSheet(next);
  }, []);

  const requestVoiceConsent = useCallback(
    (accept: () => void) => show({ kind: 'consent', accept }),
    [show],
  );
  const {
    voiceError,
    setVoiceError,
    recording,
    seconds,
    reading,
    startReading,
    startRecording,
    stopVoice,
    submitRecording,
  } = useChatVoice(home.id, lang, setDraft, requestVoiceConsent);
  const cannotSend =
    !online ||
    consent !== 'granted' ||
    chat.isReplying ||
    Boolean(recording) ||
    (id !== null && chat.messages.length === 0 && !chat.detail.data);
  const close = () => setSheet(undefined);
  const startVoice = useCallback(
    (action: () => void) => {
      if (wappiGranted) action();
      else show({ kind: 'consent', accept: action });
    },
    [wappiGranted, show],
  );

  const { reset, markSent } = scroll;

  // A chat opened elsewhere (history, hands-free) replaces this one; a chat this screen started keeps its rows.
  const { clear } = chat;
  useEffect(() => {
    if (adoptedRef.current === id) return;
    adoptedRef.current = id;
    clear();
    stopVoice();
    reset();
  }, [adoptedRef, id, clear, stopVoice, reset]);

  function openThread(next: string | null) {
    stopVoice();
    setVoiceError(undefined);
    if (next === null && id === null) {
      clear();
      reset();
    }
    copilotThreads.setActive(home.id, next);
    close();
  }

  function send(question: string, retry: boolean, typed: boolean) {
    // A retry replaces the last turn's question; a new question goes after the last row.
    markSent(chat.messages.length - (retry ? 2 : 0));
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

  const messages = chat.messages;
  const voiceControls = useRef({ reading, stopVoice, startVoice, startReading });
  useLayoutEffect(() => {
    voiceControls.current = { reading, stopVoice, startVoice, startReading };
  }, [reading, stopVoice, startVoice, startReading]);
  const toggleReading = useCallback((messageId: string, text: string) => {
    const controls = voiceControls.current;
    if (controls.reading === messageId) controls.stopVoice();
    else controls.startVoice(() => controls.startReading(messageId, text));
  }, []);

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

  return (
    <View testID="wappi-screen" className="bg-background flex-1">
      <WorkspaceHeader
        top={top}
        online={online}
        historyDisabled={chat.isReplying || consent !== 'granted'}
        historyError={chat.detail.isError && messages.length > 0}
        watchesError={watchesError}
        ratingError={actions.rate.isError && sheet?.kind !== 'feedback'}
        onHistory={() => {
          actions.edit.reset();
          actions.remove.reset();
          show({ kind: 'history' });
        }}
        onVoice={() => {
          Keyboard.dismiss();
          stopVoice();
          if (chat.isReplying) chat.stop();
          router.push({
            pathname: '/wappi/voice',
            params: id ? { conversation: id, home: home.id } : {},
          });
        }}
        onNew={() => {
          if (chat.isReplying) chat.stop();
          openThread(null);
        }}
      />
      <Animated.View className="flex-1" style={scroll.lifted}>
        <WorkspaceBody
          state={consent}
          retryConsent={() => void consents.refetch()}
          requestConsent={() => show({ kind: 'consent', accept: () => {} })}
          loadingThread={
            id !== null && messages.length === 0 && (chat.detail.isPending || chat.detail.isError)
          }
          detail={chat.detail}
        >
          {messages.length === 0 ? (
            <Greeting />
          ) : (
            <ChatList
              messages={messages}
              replying={chat.isReplying}
              scroll={scroll}
              chat={chat}
              focused={focused}
              openAnswer={openAnswer}
              rate={rate}
              online={online}
              retry={retry}
              cannotSend={cannotSend}
              followUp={followUp}
              ended={ended}
              detail={home.detail}
              ratingPending={actions.rate.isPending || !online}
              reading={reading}
              read={online && !recording && !consents.isPending ? toggleReading : undefined}
            />
          )}
        </WorkspaceBody>
      </Animated.View>
      {consent === 'granted' ? (
        <WorkspaceComposer
          tabBarSpace={tabBarSpace}
          voiceError={voiceError}
          empty={messages.length === 0}
          cannotSend={cannotSend}
          suggest={sendQuestion}
        >
          {recording ? (
            <RecordingBar
              stage={recording}
              seconds={seconds}
              cancel={stopVoice}
              submit={submitRecording}
            />
          ) : (
            <Composer
              draft={draft}
              setDraft={setDraft}
              lang={lang}
              online={online}
              mode={chat.isReplying ? 'replying' : cannotSend ? 'blocked' : 'idle'}
              send={(text) => void sendQuestion(text, false, true)}
              stop={chat.stop}
              record={() => startVoice(startRecording)}
            />
          )}
        </WorkspaceComposer>
      ) : (
        <View style={{ height: tabBarSpace }} />
      )}
      <WorkspaceSheets
        homeId={home.id}
        id={id}
        sheet={sheet}
        actions={actions}
        online={online}
        inviteConsent={consent === 'required' && focused && !consentDismissed}
        close={close}
        show={show}
        openThread={openThread}
        dismissConsent={() => {
          setConsentDismissed(true);
          close();
        }}
        rate={rate}
      />
    </View>
  );
}
