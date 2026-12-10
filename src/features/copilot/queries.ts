import { queryOptions, skipToken } from '@tanstack/react-query';

import { fetchConversations, fetchMessages } from './api';

export const copilotKeys = {
  conversations: (homeId: string) => ['copilot', homeId, 'conversations'] as const,
  messages: (homeId: string) => ['copilot', homeId, 'messages'] as const,
  thread: (homeId: string, id: string | null) => [...copilotKeys.messages(homeId), id] as const,
};

export const conversationsQuery = (homeId: string) =>
  queryOptions({
    queryKey: copilotKeys.conversations(homeId),
    queryFn: ({ signal }) => fetchConversations(signal),
  });

export const messagesQuery = (homeId: string, id: string | null) =>
  queryOptions({
    queryKey: copilotKeys.thread(homeId, id),
    queryFn: id === null ? skipToken : ({ signal }) => fetchMessages(id, signal),
  });
