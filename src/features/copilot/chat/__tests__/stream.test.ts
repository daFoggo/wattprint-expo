import { ContractError, NetworkError } from '@/lib/errors';
import { conversationReadSchema, toMessages } from '@/features/copilot/schemas';
import { applyEvent, readChatEvents } from '@/features/copilot/chat/stream';

test('records elapsed time between the start and completion of the tool trace', async () => {
  const done = (await readChatEvents(body(event('done', { message_id: 'answer', reply }))).next())
    .value!;
  const message = applyEvent(
    {
      id: 'answer',
      role: 'assistant',
      text: '',
      steps: [],
      phase: 'thinking',
      feedback: null,
      startedAt: 1000,
    },
    done,
    2200,
  );
  expect(message.duration).toBe(1200);
});

const reply = {
  intent: 'usage',
  tier: 'measured',
  steps: [{ label: 'Looking up usage', detail: 'This cycle' }],
  sql: null,
  text: 'Your usage is 123 kWh.',
  widgets: [{ kind: 'future' }, { kind: 'weather', temp: 30, feels: 35, humidity: 80 }],
  sources: [{ title: 'Usage', url: '/stats' }],
  followUps: [],
  sent: { parties: ['openrouter'], data: ['home numbers'], detail: 'daily' },
};

function body(...chunks: string[]) {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      chunks.forEach((chunk) => controller.enqueue(new TextEncoder().encode(chunk)));
      controller.close();
    },
  });
}

const event = (name: string, data: unknown) => `event: ${name}\ndata: ${JSON.stringify(data)}\n\n`;

test('applies steps and incremental text before showing the authoritative reply', async () => {
  const events = readChatEvents(
    body(
      event('meta', { conversation_id: 'thread', message_id: 'answer' }),
      event('step', reply.steps[0]),
      event('token', { text: 'Your usage' }),
      event('done', { message_id: 'answer', reply }),
    ),
  );
  let answer = applyEvent(
    { id: 'pending', role: 'assistant', text: '', steps: [], phase: 'thinking', feedback: null },
    (await events.next()).value!,
  );
  expect(answer.id).toBe('answer');
  answer = applyEvent(answer, (await events.next()).value!);
  expect(answer.steps).toEqual(reply.steps);
  answer = applyEvent(answer, (await events.next()).value!);
  expect(answer).toMatchObject({ text: 'Your usage', phase: 'streaming' });
  answer = applyEvent(answer, (await events.next()).value!);
  expect(answer).toMatchObject({
    phase: 'done',
    text: reply.text,
    reply: { widgets: [reply.widgets[1]], sent: reply.sent },
  });
});

test('keeps streamed text when an error carries partial widgets', async () => {
  const events = readChatEvents(
    body(event('error', { code: 'copilot_unavailable', message: 'Failed', reply })),
  );
  expect(
    applyEvent(
      {
        id: 'm',
        role: 'assistant',
        text: 'Partial',
        steps: [],
        phase: 'streaming',
        feedback: null,
      },
      (await events.next()).value!,
    ),
  ).toMatchObject({
    phase: 'error',
    text: 'Partial',
    error: 'copilot_unavailable',
    reply: { widgets: [reply.widgets[1]] },
  });
});

test('reports a prematurely closed stream after yielding the text received', async () => {
  const events = readChatEvents(body(event('token', { text: 'Partial' })));
  expect(await events.next()).toMatchObject({
    value: { event: 'token', data: { text: 'Partial' } },
  });
  await expect(events.next()).rejects.toBeInstanceOf(NetworkError);
});

test('reports a malformed event as a contract failure', async () => {
  await expect(readChatEvents(body(event('token', { text: 4 }))).next()).rejects.toBeInstanceOf(
    ContractError,
  );
});

test('maps the stored message and keeps its source and rating', () => {
  const at = '2026-12-05T12:00:00Z';
  const conversation = conversationReadSchema.parse({
    id: 'thread',
    title: null,
    pinned: false,
    updated_at: at,
    messages: [
      {
        id: 'answer',
        role: 'assistant',
        content: reply.text,
        reply,
        feedback: 'up',
        created_at: at,
      },
    ],
  });
  expect(toMessages(conversation)[0]).toMatchObject({
    id: 'answer',
    text: reply.text,
    feedback: 'up',
    phase: 'done',
    reply: { sources: reply.sources },
  });
});
