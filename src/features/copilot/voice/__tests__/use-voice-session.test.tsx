import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { ActionSchema, type ActionResult } from '@/features/copilot/actions/schemas';
import { classifyReply, speakPart, streamChat, transcribe } from '@/features/copilot/api';
import { recordAudio } from '@/features/copilot/voice/audio';
import { useVoiceSession } from '@/features/copilot/voice/use-voice-session';
import { i18n } from '@/i18n';
import { usePreferencesStore } from '@/stores/preferences-store';
import { rawAction } from '@/test/action-fixtures';
import { createTestQueryClient } from '@/test/render';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));
jest.mock('@/features/copilot/api', () => ({
  streamChat: jest.fn(),
  transcribe: jest.fn(),
  classifyReply: jest.fn(),
  speakPart: jest.fn(),
  readAnswer: jest.fn(),
}));
jest.mock('@/features/copilot/voice/audio', () => ({
  ensureRecordingPermission: jest.fn(async () => {}),
  recordAudio: jest.fn(),
  playMp3: jest.fn(async () => {}),
}));
// The voice task only gates on screen focus; run its action straight away.
jest.mock('@/features/copilot/voice/use-voice-task', () => {
  let active: AbortController | null = null;
  return {
    useVoiceTask: () => ({
      stop: () => active?.abort(),
      run: async (
        action: (signal: AbortSignal) => Promise<void>,
        _onError: unknown,
        onFinish: () => void,
      ) => {
        active = new AbortController();
        try {
          await action(active.signal);
        } finally {
          onFinish();
        }
      },
    }),
  };
});

const action = ActionSchema.parse({ ...rawAction, expires_at: '2099-01-01T00:00:00Z' });
const audio = new Uint8Array(new ArrayBuffer(1));

let uiCommands: unknown[] = [];

function events(kind = 'create_watch', repeat?: boolean) {
  const preview = repeat === undefined ? rawAction.preview : { ...rawAction.preview, repeat };
  const proposal = { ...rawAction, kind, preview, expires_at: '2099-01-01T00:00:00Z' };
  return (async function* () {
    yield { event: 'meta', data: { conversationId: 'c1', messageId: 'm1' } };
    yield { event: 'action_proposal', data: ActionSchema.parse(proposal) };
    yield {
      event: 'done',
      data: {
        messageId: 'm1',
        reply: {
          text: 'Shall I set it?',
          steps: [],
          actions: [ActionSchema.parse(proposal)],
          ui_commands: uiCommands,
        },
      },
    };
  })();
}

function setup(kind?: string, repeat?: boolean) {
  jest.mocked(streamChat).mockImplementation(async () => events(kind, repeat) as never);
  jest.mocked(speakPart).mockResolvedValue(new Uint8Array([1]));
  const run = jest.fn(
    async (_id: string, _thread: string | null, op: string): Promise<ActionResult> => ({
      id: action.id,
      status: op === 'confirm' ? 'succeeded' : 'cancelled',
      resources: ['watches'],
    }),
  );
  const client = createTestQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { run, wrapper };
}

/** First recording is the question; the reply window answers next; then nobody speaks. */
function record(...replies: (Uint8Array<ArrayBuffer> | undefined)[]) {
  const queue = [audio, ...replies];
  jest.mocked(recordAudio).mockImplementation(async () => queue.shift());
}

async function start(kind?: string, repeat?: boolean) {
  const { run, wrapper } = setup(kind, repeat);
  const { result } = await renderHook(() => useVoiceSession('h', undefined, 'en', jest.fn(), run), {
    wrapper,
  });
  return { run, result };
}

beforeAll(() => i18n.changeLanguage('en'));

beforeEach(() => {
  jest.clearAllMocks();
  uiCommands = [];
  jest.mocked(transcribe).mockResolvedValueOnce('báo tôi khi hoá đơn vượt 1 triệu');
});

test('asks for the card capability, shows the card, and confirms a spoken yes', async () => {
  record(audio);
  jest.mocked(transcribe).mockResolvedValueOnce('xác nhận');
  jest
    .mocked(classifyReply)
    .mockResolvedValue({ label: 'confirm', confidence: 0.95, modifyHint: null });
  const { run, result } = await start();
  await act(async () => result.current.listen());
  await waitFor(() => expect(run).toHaveBeenCalledWith(action.id, 'c1', 'confirm'));
  expect(jest.mocked(streamChat).mock.lastCall?.[4]).toEqual(['actions_v1']);
  expect(classifyReply).toHaveBeenCalledWith('xác nhận', action.id, 'en', expect.anything());
  await waitFor(() => expect(result.current.proposal?.status).toBe('succeeded'));
});

test.each([
  [true, 'Repeats every time'],
  [false, 'Fires once'],
  [undefined, undefined],
])('the spoken question says whether the alert repeats (repeat=%s)', async (repeat, phrase) => {
  record();
  const { result } = await start('create_watch', repeat);
  await act(async () => result.current.listen());
  // Let the flow finish (nobody answers twice) so it cannot leak into the next test.
  await waitFor(() => expect(result.current.waiting).toBe(true), { timeout: 4000 });
  const said = jest.mocked(speakPart).mock.calls.map((c) => c[0]);
  const ask = said.find((text) => text.startsWith('Set an alert.')) ?? '';
  expect(ask).toContain('Say confirm or cancel.');
  if (phrase) expect(ask).toContain(phrase);
  else expect(ask).not.toMatch(/Repeats|Fires once/);
});

test('a tap-only kind is never confirmed by voice', async () => {
  record(audio);
  const { run, result } = await start('cancel_watch');
  await act(async () => result.current.listen());
  await waitFor(() => expect(result.current.waiting).toBe(true), { timeout: 4000 });
  expect(run).not.toHaveBeenCalled();
  expect(classifyReply).not.toHaveBeenCalled();
  expect(result.current.proposal?.status).toBe('proposed');
});

test('a modify cancels the old card and starts a new chat turn with the words', async () => {
  record(audio);
  jest.mocked(transcribe).mockResolvedValueOnce('make it 800k');
  jest
    .mocked(classifyReply)
    .mockResolvedValue({ label: 'modify', confidence: 0.9, modifyHint: null });
  const { run, result } = await start();
  await act(async () => result.current.listen());
  await waitFor(() => expect(streamChat).toHaveBeenCalledTimes(2));
  expect(jest.mocked(streamChat).mock.calls[1][0]).toBe('make it 800k');
  expect(run).toHaveBeenCalledWith(action.id, 'c1', 'cancel');
});

test('offline classify leaves the card for a tap and runs nothing', async () => {
  record(audio);
  jest.mocked(transcribe).mockResolvedValueOnce('xác nhận');
  jest.mocked(classifyReply).mockRejectedValue(new Error('offline'));
  const { run, result } = await start();
  await act(async () => result.current.listen());
  await waitFor(() => expect(result.current.waiting).toBe(true), { timeout: 4000 });
  expect(run).not.toHaveBeenCalled();
  expect(result.current.proposal?.status).toBe('proposed');
});

test('a tap on Confirm runs the same request and the card shows the result', async () => {
  record();
  const { run, result } = await start();
  await act(async () => result.current.listen());
  await waitFor(() => expect(result.current.waiting).toBe(true), { timeout: 4000 });
  await act(async () => result.current.actOnCard('confirm'));
  expect(run).toHaveBeenCalledWith(action.id, 'c1', 'confirm');
  expect(result.current.proposal?.status).toBe('succeeded');
});

test('Interrupt while the reply window is open cancels the proposal', async () => {
  let calls = 0;
  jest.mocked(recordAudio).mockImplementation(
    (signal: AbortSignal) =>
      new Promise((resolve) => {
        if (++calls === 1) resolve(audio);
        else signal.addEventListener('abort', () => resolve(undefined));
      }),
  );
  const { run, result } = await start();
  await act(async () => result.current.listen());
  await waitFor(() => expect(result.current.phase).toBe('confirming'), { timeout: 4000 });
  await act(async () => result.current.interrupt());
  await waitFor(() => expect(run).toHaveBeenCalledWith(action.id, 'c1', 'cancel'));
  expect(classifyReply).not.toHaveBeenCalled();
  await act(async () => result.current.stop());
});

test('a device-only command of the answer applies after done; navigate never does (D11)', async () => {
  uiCommands = [
    { id: 'u1', kind: 'set_theme', value: 'dark', auto: false },
    { id: 'u2', kind: 'set_language', value: 'vi', auto: false },
    { id: 'u3', kind: 'navigate', target: { key: 'plan', params: {} }, auto: true },
  ];
  usePreferencesStore.setState({ theme: 'light', language: 'en' });
  record();
  const { result } = await start('create_watch');
  await act(async () => result.current.listen());
  await waitFor(() => expect(usePreferencesStore.getState().theme).toBe('dark'));
  expect(usePreferencesStore.getState().language).toBe('vi');
  // Let the flow finish (nobody answers) so it cannot leak into the next test.
  await waitFor(() => expect(result.current.waiting).toBe(true), { timeout: 4000 });
  await i18n.changeLanguage('en');
  usePreferencesStore.setState({ theme: 'system', language: undefined });
});

test('the card can be confirmed only after done: the server stores the proposal just before it', async () => {
  let release: () => void = () => {};
  const gate = new Promise<void>((resolve) => (release = resolve));
  record();
  const { result } = await start('create_watch');
  jest.mocked(streamChat).mockImplementation(
    async () =>
      (async function* () {
        for await (const event of events('create_watch')) {
          if (event.event === 'done') await gate;
          yield event;
        }
      })() as never,
  );
  await act(async () => result.current.listen());
  await waitFor(() => expect(result.current.proposal).toBeTruthy());
  expect(result.current.cardReady).toBe(false);
  await act(async () => release());
  await waitFor(() => expect(result.current.cardReady).toBe(true));
  await waitFor(() => expect(result.current.waiting).toBe(true), { timeout: 4000 });
});

test('a theme command still applies when Interrupt cuts the answer before done', async () => {
  uiCommands = [{ id: 'u1', kind: 'set_theme', value: 'dark', auto: false }];
  usePreferencesStore.setState({ theme: 'light' });
  let release: () => void = () => {};
  const gate = new Promise<void>((resolve) => (release = resolve));
  record();
  const { result } = await start('create_watch');
  jest.mocked(streamChat).mockImplementation(
    async () =>
      (async function* () {
        for await (const event of events('create_watch')) {
          if (event.event === 'done') await gate;
          yield event;
        }
      })() as never,
  );
  await act(async () => result.current.listen());
  await waitFor(() => expect(result.current.proposal).toBeTruthy());
  await act(async () => result.current.interrupt());
  await act(async () => release());
  await waitFor(() => expect(usePreferencesStore.getState().theme).toBe('dark'));
  usePreferencesStore.setState({ theme: 'system' });
});
