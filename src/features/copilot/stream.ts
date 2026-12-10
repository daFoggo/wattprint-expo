import { ContractError, NetworkError } from '@/lib/errors';
import { readSseEvents } from '@/lib/sse';

import { chatEventSchema, type AssistantMessage, type ChatEvent } from './schemas';

export async function* readChatEvents(
  body: ReadableStream<Uint8Array>,
): AsyncGenerator<ChatEvent, void> {
  try {
    for await (const event of readSseEvents(body, (raw) => chatEventSchema.parse(raw))) {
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

export function applyEvent(message: AssistantMessage, event: ChatEvent): AssistantMessage {
  switch (event.event) {
    case 'meta':
      return { ...message, id: event.data.message_id };
    case 'step':
      return { ...message, phase: 'working', steps: [...message.steps, event.data] };
    case 'token':
      return { ...message, phase: 'streaming', text: message.text + event.data.text };
    case 'done':
      return {
        ...message,
        id: event.data.message_id,
        phase: 'done',
        text: event.data.reply.text,
        steps: event.data.reply.steps,
        reply: event.data.reply,
      };
    case 'error':
      return {
        ...message,
        phase: 'error',
        error: event.data.code,
        reply: event.data.reply ?? undefined,
      };
  }
}
