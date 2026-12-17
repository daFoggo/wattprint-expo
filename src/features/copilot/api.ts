import { z } from 'zod';

import { apiClient } from '@/lib/auth/session';
import { ContractError } from '@/lib/errors';
import { readChatEvents } from '@/features/copilot/chat/stream';
import { readActionResult } from '@/features/copilot/actions/events';
import { maxAudio, VoiceError } from '@/features/copilot/voice/voice-errors';
import {
  ActionResultSchema,
  type ActionOp,
  type ActionResult,
} from '@/features/copilot/actions/schemas';

import {
  conversationReadSchema,
  conversationSummaryReadSchema,
  toConversation,
  toMessages,
  transcriptSchema,
  type Rating,
} from './schemas';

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
  /** What this screen can show beyond text; without `actions_v1` Wappi never proposes a change. */
  capabilities: readonly string[] = [],
) {
  const response = await apiClient.stream('/copilot/chat', {
    method: 'POST',
    body: { question, conversation_id: id, lang, capabilities },
    headers: { Accept: 'text/event-stream' },
    signal,
  });
  if (!response.body || !response.headers.get('Content-Type')?.startsWith('text/event-stream')) {
    throw new ContractError('Expected a chat event stream', []);
  }
  return readChatEvents(response.body);
}

type Language = 'en' | 'vi';

export async function transcribe(
  bytes: Uint8Array<ArrayBuffer>,
  lang: Language,
  signal: AbortSignal,
) {
  if (bytes.byteLength > maxAudio) throw new VoiceError('tooLarge');
  const result = await apiClient.request(`/copilot/voice/transcribe?lang=${lang}`, {
    method: 'POST',
    rawBody: bytes,
    headers: { 'Content-Type': 'audio/mp4' },
    schema: transcriptSchema,
    signal,
    timeoutMs: 60_000,
  });
  return result.text.trim();
}

const mp3Headers = { Accept: 'audio/mpeg' };

async function readMp3(response: Awaited<ReturnType<typeof apiClient.stream>>) {
  const type = response.headers.get('Content-Type')?.split(';', 1)[0].trim().toLowerCase();
  if (type !== 'audio/mpeg') {
    await response.body?.cancel().catch(() => undefined);
    throw new ContractError('Expected MP3 audio', []);
  }
  const bytes = await response.bytes();
  if (!bytes.byteLength) throw new ContractError('Empty MP3 audio', []);
  return bytes;
}

export async function speakPart(text: string, lang: Language, signal: AbortSignal) {
  return readMp3(
    await apiClient.stream('/copilot/voice/speak', {
      method: 'POST',
      body: { text, lang },
      headers: mp3Headers,
      signal,
    }),
  );
}

export async function readAnswer(id: string, lang: Language, signal: AbortSignal) {
  return readMp3(
    await apiClient.stream(`/copilot/messages/${encodeURIComponent(id)}/speech?lang=${lang}`, {
      headers: mp3Headers,
      signal,
    }),
  );
}

/** Confirm, cancel or undo a proposal: the server answers with the action's new state. */
export const postAction = (id: string, op: ActionOp, signal?: AbortSignal) =>
  apiClient.request(`/copilot/actions/${encodeURIComponent(id)}/${op}`, {
    method: 'POST',
    schema: ActionResultSchema,
    signal,
  });

/** Waits on SSE for an in-flight action to finish and emit `action_result`. */
export async function streamActionResult(id: string, signal?: AbortSignal): Promise<ActionResult> {
  const response = await apiClient.stream(`/copilot/actions/${encodeURIComponent(id)}/events`, {
    headers: { Accept: 'text/event-stream' },
    signal,
  });
  if (!response.body || !response.headers.get('Content-Type')?.startsWith('text/event-stream')) {
    await response.body?.cancel().catch(() => undefined);
    throw new ContractError('Expected an action event stream', []);
  }
  return readActionResult(response.body);
}

export const verdictSchema = z
  .object({
    label: z.enum(['confirm', 'cancel', 'modify', 'unclear', 'needs_tap']),
    confidence: z.number(),
    modify_hint: z.string().nullish(),
  })
  .transform(({ modify_hint, ...rest }) => ({ ...rest, modifyHint: modify_hint }));

/** What a spoken reply means for one pending card. The server runs nothing; the client acts. */
export const classifyReply = (
  transcript: string,
  actionId: string,
  locale: Language,
  signal: AbortSignal,
) =>
  apiClient.request('/copilot/voice/classify-reply', {
    method: 'POST',
    body: { transcript, action_id: actionId, locale },
    schema: verdictSchema,
    signal,
    timeoutMs: 25_000,
  });
