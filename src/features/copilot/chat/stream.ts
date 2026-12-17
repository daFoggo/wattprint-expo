import { ContractError, NetworkError } from '@/lib/errors';
import { readSseEvents, type RawSseEvent } from '@/lib/sse';
import { chatEventSchema, type AssistantMessage, type ChatEvent } from '@/features/copilot/schemas';

const coreEvents = new Set(['meta', 'step', 'token', 'done', 'error']);

/** An event of a kind this app does not know (or an optional one it cannot read) is skipped. */
function parseEvent(raw: RawSseEvent) {
  const parsed = chatEventSchema.safeParse(raw);
  if (parsed.success) return parsed.data;
  if (coreEvents.has(raw.event)) throw parsed.error;
  return undefined;
}

export async function* readChatEvents(
  body: ReadableStream<Uint8Array>,
): AsyncGenerator<ChatEvent, void> {
  try {
    for await (const event of readSseEvents(body, parseEvent)) {
      if (!event) continue;
      yield event;
      if (event.event === 'done' || event.event === 'error') return;
    }
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') throw error;
    if (error instanceof SyntaxError) throw new ContractError('Invalid chat event JSON', []);
    if (error instanceof Error && 'issues' in error && Array.isArray(error.issues)) {
      throw new ContractError('Invalid chat event', error.issues);
    }
    throw new NetworkError('Chat stream interrupted', { cause: error });
  }
  throw new NetworkError('Chat stream ended before the answer');
}

export function applyEvent(
  message: AssistantMessage,
  event: ChatEvent,
  now = Date.now(),
): AssistantMessage {
  const duration =
    message.duration ?? (message.startedAt === undefined ? undefined : now - message.startedAt);
  switch (event.event) {
    case 'meta':
      return { ...message, id: event.data.messageId };
    case 'step':
      return {
        ...message,
        phase: 'working',
        duration: undefined,
        steps: [...message.steps, event.data],
      };
    case 'token':
      return { ...message, duration, phase: 'streaming', text: message.text + event.data.text };
    case 'done':
      return {
        ...message,
        id: event.data.messageId,
        phase: 'done',
        duration,
        text: event.data.reply.text,
        steps: event.data.reply.steps,
        reply: event.data.reply,
        actions: event.data.reply.actions,
        uiCommands: event.data.reply.ui_commands,
      };
    case 'action_proposal':
      return { ...message, actions: [...(message.actions ?? []), event.data] };
    case 'ui_command':
      return { ...message, uiCommands: [...(message.uiCommands ?? []), event.data] };
    case 'error':
      return {
        ...message,
        phase: 'error',
        duration,
        error: event.data.code,
        reply: event.data.reply ?? undefined,
      };
  }
}
