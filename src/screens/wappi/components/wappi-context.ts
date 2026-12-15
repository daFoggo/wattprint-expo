import { createContext, use } from 'react';

import type { LiveAnswer } from '@/features/copilot/chat/live-answer';
import type { useChat } from '@/features/copilot/chat/use-chat';
import type { useConversationActions } from '@/features/copilot/chat/use-conversation-actions';
import type { AssistantMessage, Message, Rating } from '@/features/copilot/schemas';
import type { useChatVoice } from '@/features/copilot/voice/use-chat-voice';
import type { VoiceIssue } from '@/features/copilot/voice/voice-errors';
import type { Home } from '@/features/household/schemas';
import type { useChatScroll } from '@/screens/wappi/use-chat-scroll';

import type { AnswerSheet } from './answer-card';
import type { WorkspaceSheet } from './workspace-sheets';

export type WappiState = {
  id: string | null;
  messages: Message[];
  replying: boolean;
  live: LiveAnswer | undefined;
  failedQuestion: string | undefined;
  acceptedFailedQuestion: boolean;
  detail: ReturnType<typeof useChat>['detail'];
  loadingThread: boolean;
  consent: 'pending' | 'unread' | 'required' | 'granted';
  inviteConsent: boolean;
  draft: string;
  cannotSend: boolean;
  online: boolean;
  recording: ReturnType<typeof useChatVoice>['recording'];
  seconds: number;
  reading: string | undefined;
  canRead: boolean;
  voiceError: VoiceIssue | undefined;
  ended: ReadonlySet<string>;
  watchesError: boolean;
  historyDisabled: boolean;
  historyError: boolean;
  ratingPending: boolean;
  ratingError: boolean;
  sheet: WorkspaceSheet | undefined;
  conversationActions: ReturnType<typeof useConversationActions>;
  scroll: ReturnType<typeof useChatScroll>;
};

export type WappiActions = {
  meta: {
    home: Home;
    lang: 'en' | 'vi';
    focused: boolean;
    top: number;
    tabBarSpace: number;
  };
  setDraft: (value: string) => void;
  sendQuestion: (value: string, retry?: boolean, typed?: boolean) => void;
  stopReply: () => void;
  retryLast: () => void;
  followUp: (text: string) => void;
  openThread: (next: string | null) => void;
  openHistory: () => void;
  openVoiceMode: () => void;
  startNewChat: () => void;
  retryConsent: () => void;
  requestConsent: () => void;
  dismissConsent: () => void;
  showSheet: (sheet: WorkspaceSheet) => void;
  closeSheet: () => void;
  openAnswer: (kind: AnswerSheet, answer: AssistantMessage) => void;
  rate: (messageId: string, value: Rating, share?: boolean) => void;
  toggleReading: (messageId: string, text: string) => void;
  startRecording: () => void;
  stopVoice: () => void;
  submitRecording: () => void;
  notify: (message: string) => void;
};

export const WappiStateContext = createContext<WappiState | null>(null);
export const WappiActionsContext = createContext<WappiActions | null>(null);

export function useWappiState(): WappiState {
  const ctx = use(WappiStateContext);
  if (!ctx) throw new Error('useWappiState must be used inside <WappiProvider>');
  return ctx;
}

export function useWappiActions(): WappiActions {
  const ctx = use(WappiActionsContext);
  if (!ctx) throw new Error('useWappiActions must be used inside <WappiProvider>');
  return ctx;
}
