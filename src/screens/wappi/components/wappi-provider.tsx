import { router, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useConversationActions } from '@/features/copilot/chat/use-conversation-actions';
import type { AssistantMessage, Rating } from '@/features/copilot/schemas';
import { useChatVoice } from '@/features/copilot/voice/use-chat-voice';
import type { Home } from '@/features/household/schemas';
import { useOnline } from '@/hooks/use-online';
import { TAB_BAR_HEIGHT, tabBarBottom } from '@/hooks/use-tab-bar-inset';
import { useChatScroll } from '@/screens/wappi/use-chat-scroll';
import { useWorkspaceChat } from '@/screens/wappi/use-workspace-chat';
import { copilotThreads } from '@/stores/copilot-thread-store';
import { showSnackbar } from '@/stores/snackbar-store';

import type { AnswerSheet } from './answer-card';
import {
  useWappiActions,
  useWappiState,
  WappiActionsContext,
  WappiStateContext,
  type WappiActions,
  type WappiState,
} from './wappi-context';
import type { WorkspaceSheet } from './workspace-sheets';

export { useWappiActions, useWappiState };

export function WappiProvider({ home, children }: { home: Home; children: ReactNode }) {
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
  const conversationActions = useConversationActions(home.id);
  const [sheet, setSheet] = useState<WorkspaceSheet>();
  const { top, bottom } = useSafeAreaInsets();
  const tabBarSpace = Platform.OS === 'ios' ? 0 : tabBarBottom(bottom) + TAB_BAR_HEIGHT + 16;
  const scroll = useChatScroll(chat.messages.length, chat.isReplying, tabBarSpace);
  const online = useOnline();
  const lang: 'en' | 'vi' = i18n.resolvedLanguage === 'vi' ? 'vi' : 'en';

  const showSheet = useCallback((next: WorkspaceSheet) => {
    Keyboard.dismiss();
    setSheet(next);
  }, []);
  const closeSheet = useCallback(() => setSheet(undefined), []);

  const requestVoiceConsent = useCallback(
    (accept: () => void) => showSheet({ kind: 'consent', accept }),
    [showSheet],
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

  const startVoice = useCallback(
    (action: () => void) => {
      if (wappiGranted) action();
      else showSheet({ kind: 'consent', accept: action });
    },
    [wappiGranted, showSheet],
  );

  const { reset, markSent } = scroll;
  const { clear } = chat;
  useEffect(() => {
    if (adoptedRef.current === id) return;
    adoptedRef.current = id;
    clear();
    stopVoice();
    reset();
  }, [adoptedRef, id, clear, stopVoice, reset]);

  const { mutate: submitRating, reset: resetRating } = conversationActions.rate;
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

  const live = {
    id,
    lang,
    cannotSend,
    wappiGranted,
    chat,
    reading,
    stopVoice,
    startVoice,
    startReading,
    startRecording,
    setVoiceError,
    consents,
    conversationActions,
    markSent,
    reset,
    clear,
  };
  const liveRef = useRef(live);
  useEffect(() => {
    liveRef.current = live;
  });

  const openThread = useCallback(
    (next: string | null) => {
      const cur = liveRef.current;
      cur.stopVoice();
      cur.setVoiceError(undefined);
      if (next === null && cur.id === null) {
        cur.clear();
        cur.reset();
      }
      copilotThreads.setActive(home.id, next);
      closeSheet();
    },
    [home.id, closeSheet],
  );

  const sendQuestion = useCallback(
    (value: string, retry = false, typed = false) => {
      const cur = liveRef.current;
      const question = value.trim();
      if (!question || question.length > 2000 || cur.cannotSend) return;
      const runSend = () => {
        const latest = liveRef.current;
        latest.markSent(latest.chat.messages.length - (retry ? 2 : 0));
        void latest.chat.send(question, latest.lang, retry);
        if (typed) copilotThreads.clearDraft(home.id, latest.id);
      };
      if (cur.wappiGranted) runSend();
      else showSheet({ kind: 'consent', accept: runSend });
    },
    [home.id, showSheet],
  );

  const retryLast = useCallback(() => {
    sendQuestion(liveRef.current.chat.failedQuestion ?? '', true);
  }, [sendQuestion]);

  const followUp = useCallback((text: string) => sendQuestion(text), [sendQuestion]);

  const toggleReading = useCallback((messageId: string, text: string) => {
    const cur = liveRef.current;
    if (cur.reading === messageId) cur.stopVoice();
    else cur.startVoice(() => cur.startReading(messageId, text));
  }, []);

  const actionsValue = useMemo<WappiActions>(
    () => ({
      meta: { home, lang, focused, top, tabBarSpace },
      setDraft,
      sendQuestion,
      stopReply: () => liveRef.current.chat.stop(),
      retryLast,
      followUp,
      openThread,
      openHistory: () => {
        const cur = liveRef.current;
        cur.conversationActions.edit.reset();
        cur.conversationActions.remove.reset();
        showSheet({ kind: 'history' });
      },
      openVoiceMode: () => {
        const cur = liveRef.current;
        Keyboard.dismiss();
        cur.stopVoice();
        if (cur.chat.isReplying) cur.chat.stop();
        router.push({
          pathname: '/wappi/voice',
          params: cur.id ? { conversation: cur.id, home: home.id } : {},
        });
      },
      startNewChat: () => {
        const cur = liveRef.current;
        if (cur.chat.isReplying) cur.chat.stop();
        openThread(null);
      },
      retryConsent: () => void liveRef.current.consents.refetch(),
      requestConsent: () => showSheet({ kind: 'consent', accept: () => {} }),
      dismissConsent: () => {
        setConsentDismissed(true);
        closeSheet();
      },
      showSheet,
      closeSheet,
      openAnswer,
      rate,
      toggleReading,
      startRecording: () => liveRef.current.startVoice(liveRef.current.startRecording),
      stopVoice,
      submitRecording,
      notify: showSnackbar,
    }),
    [
      home,
      lang,
      focused,
      top,
      tabBarSpace,
      setDraft,
      sendQuestion,
      retryLast,
      followUp,
      openThread,
      showSheet,
      setConsentDismissed,
      closeSheet,
      openAnswer,
      rate,
      toggleReading,
      stopVoice,
      submitRecording,
    ],
  );

  const messages = chat.messages;
  const stateValue: WappiState = {
    id,
    messages,
    replying: chat.isReplying,
    live: chat.live,
    failedQuestion: chat.failedQuestion,
    acceptedFailedQuestion: chat.acceptedFailedQuestion,
    detail: chat.detail,
    loadingThread:
      id !== null && messages.length === 0 && (chat.detail.isPending || chat.detail.isError),
    consent,
    inviteConsent: consent === 'required' && focused && !consentDismissed,
    draft,
    cannotSend,
    online,
    recording,
    seconds,
    reading,
    canRead: online && !recording && !consents.isPending,
    voiceError,
    ended,
    watchesError,
    historyDisabled: chat.isReplying || consent !== 'granted',
    historyError: chat.detail.isError && messages.length > 0,
    ratingPending: conversationActions.rate.isPending || !online,
    ratingError: conversationActions.rate.isError && sheet?.kind !== 'feedback',
    sheet,
    conversationActions,
    scroll,
  };

  return (
    <WappiActionsContext value={actionsValue}>
      <WappiStateContext value={stateValue}>{children}</WappiStateContext>
    </WappiActionsContext>
  );
}
