import {
  ActionSchema,
  ActionResultSchema,
  UiCommandSchema,
} from '@/features/copilot/actions/schemas';
import { conversationReadSchema } from '@/features/copilot/schemas';
import { id, rawAction } from '@/test/action-fixtures';
import { readChatEvents } from '@/features/copilot/chat/stream';

const body = (...chunks: string[]) =>
  new ReadableStream<Uint8Array>({
    start(c) {
      chunks.forEach((chunk) => c.enqueue(new TextEncoder().encode(chunk)));
      c.close();
    },
  });
const sse = (name: string, data: unknown) => `event: ${name}\ndata: ${JSON.stringify(data)}\n\n`;
const reply = {
  intent: 'x',
  tier: 'measured',
  steps: [],
  sql: null,
  text: 'ok',
  sources: [],
  widgets: [],
  followUps: [],
};

test('reads an action and converts its expiry', () => {
  const action = ActionSchema.parse(rawAction);
  expect(action.status).toBe('proposed');
  expect(action.expiresAt).toBe(Date.parse(rawAction.expires_at));
  expect(action.preview.after).toBe('Bill > 1,000,000 ₫');
  expect(action.preview).not.toHaveProperty('extra');
});

test('reads action results and ui commands', () => {
  expect(
    ActionResultSchema.parse({
      id,
      status: 'succeeded',
      result: { watch_id: id },
      undo: { until: '2026-12-19T10:00:00+07:00' },
      target: { key: 'alerts', params: { watch: id } },
      resources: ['watches'],
      message: 'Alert set',
      error: null,
    }).undo?.until,
  ).toBe(Date.parse('2026-12-19T10:00:00+07:00'));
  const nav = UiCommandSchema.parse({ id, kind: 'navigate', target: { key: 'bill' }, value: null });
  expect(nav).toMatchObject({ kind: 'navigate', auto: false });
});

test('a stream carries proposals and commands; unknown or bad optional events are skipped', async () => {
  const events = [];
  for await (const e of readChatEvents(
    body(
      sse('action_proposal', rawAction),
      sse('future_event', { a: 1 }),
      sse('action_proposal', { nonsense: true }),
      sse('ui_command', { id, kind: 'set_theme', value: 'dark', auto: false }),
      sse('done', { message_id: 'm', reply }),
    ),
  ))
    events.push(e.event);
  expect(events).toEqual(['action_proposal', 'ui_command', 'done']);
});

test('a malformed core event still fails the answer', async () => {
  await expect(
    (async () => {
      for await (const e of readChatEvents(body(sse('token', { nope: 1 })))) void e;
    })(),
  ).rejects.toThrow();
});

test('reply keeps readable actions and drops unreadable ones; old replies get none', () => {
  const read = conversationReadSchema.parse({
    id: 'c',
    title: null,
    pinned: false,
    updated_at: '2026-12-18T10:00:00+07:00',
    messages: [
      {
        id: 'a',
        role: 'assistant',
        content: 'ok',
        reply: { ...reply, actions: [rawAction, { status: 'weird' }], ui_commands: [] },
        feedback: null,
        created_at: '2026-12-18T10:00:00+07:00',
      },
      {
        id: 'b',
        role: 'assistant',
        content: 'old',
        reply,
        feedback: null,
        created_at: '2026-12-18T10:00:00+07:00',
      },
    ],
  });
  expect(read.messages[0].reply?.actions).toHaveLength(1);
  expect(read.messages[1].reply?.actions).toEqual([]);
});

test('keeps the server note on a preview and ignores fields it does not know', () => {
  const action = ActionSchema.parse({
    ...rawAction,
    preview: { ...rawAction.preview, note: 'This cannot be undone.', future: 1 },
  });
  expect(action.preview.note).toBe('This cannot be undone.');
  expect(action.preview).not.toHaveProperty('future');
});

test('a result carries a follow-up proposal; one that cannot be read is dropped, not the result', () => {
  const base = { id, status: 'succeeded', resources: ['plan'] };
  expect(ActionResultSchema.parse({ ...base, follow_up: rawAction }).follow_up?.id).toBe(id);
  const bad = ActionResultSchema.parse({ ...base, follow_up: { id: 1 } });
  expect(bad.status).toBe('succeeded');
  expect(bad.follow_up).toBeUndefined();
});

test('reads provenance source on a system proposal and ignores unknown fields', () => {
  const action = ActionSchema.parse({
    ...rawAction,
    provenance: { source: 'system', alert: id, extra: true },
  });
  expect(action.provenance).toEqual({ source: 'system' });
  expect(ActionSchema.parse({ ...rawAction, provenance: { bad: 1 } }).provenance).toBeNull();
  expect(ActionSchema.parse(rawAction).provenance).toBeNull();
});
