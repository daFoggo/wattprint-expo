import { z } from 'zod';

import { ContractError } from '@/lib/errors';
import { apiClient } from '@/lib/session';

import {
  conversationReadSchema,
  conversationSummaryReadSchema,
  toConversation,
  toMessages,
  type Rating,
} from './schemas';
import { readChatEvents } from './stream';

const conversationsPath = '/copilot/conversations';
const conversationPath = (id: string) => `${conversationsPath}/${encodeURIComponent(id)}`;

export async function fetchConversations(signal?: AbortSignal) {
  const rows = await apiClient.request(conversationsPath, {
    schema: z.array(conversationSummaryReadSchema),
    signal,
  });
  return rows.map(toConversation);
}

export async function fetchMessages(id: string, signal?: AbortSignal) {
  const row = await apiClient.request(conversationPath(id), {
    schema: conversationReadSchema,
    signal,
  });
  return toMessages(row);
}

export type ConversationPatch = { title?: string; pinned?: boolean };

export async function patchConversation(id: string, body: ConversationPatch) {
  const row = await apiClient.request(conversationPath(id), {
    method: 'PATCH',
    body,
    schema: conversationSummaryReadSchema,
  });
  return toConversation(row);
}

export const deleteConversations = (id?: string) =>
  apiClient.request(id ? conversationPath(id) : conversationsPath, {
    method: 'DELETE',
    schema: z.undefined(),
  });

export const rateMessage = (id: string, value: Rating, shareContent: boolean) =>
  apiClient.request(`/copilot/messages/${encodeURIComponent(id)}/feedback`, {
    method: 'PUT',
    body: { value, share_content: shareContent },
    schema: z.undefined(),
  });

export async function streamChat(
  question: string,
  id: string | null,
  lang: 'en' | 'vi',
  signal: AbortSignal,
) {
  const response = await apiClient.stream('/copilot/chat', {
    method: 'POST',
    body: { question, conversation_id: id, lang },
    headers: { Accept: 'text/event-stream' },
    signal,
  });
  if (!response.body || !response.headers.get('Content-Type')?.startsWith('text/event-stream')) {
    throw new ContractError('Expected a chat event stream', []);
  }
  return readChatEvents(response.body);
}
