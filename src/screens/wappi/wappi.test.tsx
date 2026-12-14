import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { requestRecordingPermissionsAsync } from 'expo-audio';
import * as Clipboard from 'expo-clipboard';
import { AccessibilityInfo } from 'react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { alertsKeys } from '@/features/alerts/queries';
import * as widgets from '@/features/copilot/components/widget-view';
import { copilotThreads } from '@/stores/copilot-thread-store';
import { conversationsQuery, messagesQuery } from '@/features/copilot/queries';
import { home, viewerHome } from '@/features/household/fixtures';
import { homeQuery } from '@/features/household/queries';
import { consentsQuery } from '@/features/privacy/queries';
import { i18n } from '@/i18n';
import labels from '@/i18n/locales/areas/wappi.en.json';
import { apiClient } from '@/lib/auth/session';
import { useSnackbarStore } from '@/stores/snackbar-store';

import { Wappi } from './wappi-screen';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn(), stream: jest.fn() } }));
jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useFocusEffect: jest.requireActual('react').useEffect,
  useIsFocused: () => true,
}));
jest.mock('@/hooks/use-tab-bar-inset', () => ({ useTabBarInset: () => 84 }));
jest.mock('expo-audio', () => ({
  requestRecordingPermissionsAsync: jest.fn(),
  RecordingPresets: { HIGH_QUALITY: {} },
}));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn() }));

const question = 'How much will I pay this cycle?';

beforeEach(async () => {
  // A still Wappi: its frame loop would redraw the whole screen test thirty times a second.
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  await i18n.changeLanguage('en');
  jest.clearAllMocks();
  // A queued once-stream from a failed test must not leak into the next one.
  jest.mocked(apiClient.stream).mockReset();
});

afterEach(() => {
  useSnackbarStore.getState().hide();
  copilotThreads.reset();
});

async function openWappi({ viewer = false, granted = false, hasHistory = false } = {}) {
  const selectedHome = viewer ? viewerHome : home;
  const client = new QueryClient({
    defaultOptions: {
      queries: { staleTime: Infinity, gcTime: Infinity, retry: false },
      mutations: { gcTime: Infinity },
    },
  });
  client.setQueryData(homeQuery().queryKey, selectedHome);
  client.setQueryData(consentsQuery().queryKey, [{ purpose: 'wappi', granted }]);
  client.setQueryData(
    conversationsQuery(selectedHome.id).queryKey,
    hasHistory ? [{ id: 'thread', title: 'Our bill', pinned: false, updatedAt: 1 }] : [],
  );
  await render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>
        <Wappi />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );
  return client;
}

async function press(name: string) {
  await act(async () => {
    await fireEvent.press(screen.getByRole('button', { name }));
  });
}

function streamEvents(events: [string, unknown][], keepOpen = false) {
  let source!: ReadableStreamDefaultController<Uint8Array>;
  const encode = (name: string, data: unknown) =>
    new TextEncoder().encode(`event: ${name}\ndata: ${JSON.stringify(data)}\n\n`);
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      source = controller;
      for (const [name, data] of events) controller.enqueue(encode(name, data));
      if (!keepOpen) controller.close();
    },
  });
  jest.mocked(apiClient.stream).mockResolvedValueOnce({
    body,
    headers: new Headers({ 'Content-Type': 'text/event-stream' }),
  } as Awaited<ReturnType<typeof apiClient.stream>>);
  return {
    push: (name: string, data: unknown) => source.enqueue(encode(name, data)),
    close: () => source.close(),
  };
}

function streamPartial() {
  streamEvents([['token', { text: 'The current bill' }]]);
}

test('shows the invitation instead of the chat until Wappi is allowed, then sends', async () => {
  jest.mocked(apiClient.request).mockResolvedValue({ purpose: 'wappi', granted: true });
  streamPartial();
  await openWappi();
  expect(screen.getByText(labels.consent.rows.where)).toBeTruthy();
  await press(labels.consent.decline);
  expect(screen.queryByLabelText(labels.composer)).toBeNull();
  expect(screen.getByText(labels.consent.required.title)).toBeTruthy();
  await press(labels.consent.required.action);
  await press(labels.consent.accept);
  await fireEvent.changeText(await screen.findByLabelText(labels.composer), question);
  await press(labels.send);
  await waitFor(() =>
    expect(apiClient.stream).toHaveBeenCalledWith(
      '/copilot/chat',
      expect.objectContaining({
        body: { question, conversation_id: null, lang: 'en' },
      }),
    ),
  );
});

test('hides the chat again when the backend says consent is required', async () => {
  streamEvents([['error', { code: 'consent_required', message: 'consent', reply: null }]]);
  await openWappi({ granted: true });
  await fireEvent.changeText(screen.getByLabelText(labels.composer), question);
  await press(labels.send);
  expect(await screen.findByText(labels.consent.required.title)).toBeTruthy();
  expect(screen.queryByLabelText(labels.composer)).toBeNull();
});

test('a demo guest can send and keeps partial text when the stream drops', async () => {
  streamPartial();
  await openWappi({ viewer: true, granted: true });
  await fireEvent.changeText(screen.getByLabelText(labels.composer), question);
  await press(labels.send);
  expect(await screen.findByText('The current bill')).toBeTruthy();
  expect(await screen.findByText(labels.errors.network)).toBeTruthy();
  streamPartial();
  await press(labels.retry);
  expect(apiClient.stream).toHaveBeenCalledTimes(2);
});

test('holds personal details until the user sends them masked', async () => {
  streamPartial();
  await openWappi({ granted: true });
  await fireEvent.changeText(
    screen.getByLabelText(labels.composer),
    'Email me at house@example.com',
  );
  expect(screen.getByText(new RegExp(labels.privacy.blocked.slice(0, 20)))).toBeTruthy();
  expect(screen.getByRole('button', { name: labels.send })).toBeDisabled();
  await fireEvent(screen.getByLabelText(labels.composer), 'submitEditing');
  expect(apiClient.stream).not.toHaveBeenCalled();
  await press(labels.privacy.send);
  expect(apiClient.stream).toHaveBeenCalledWith(
    '/copilot/chat',
    expect.objectContaining({
      body: { question: 'Email me at [email]', conversation_id: null, lang: 'en' },
    }),
  );
});

test('keeps the typed draft when a suggestion is sent', async () => {
  streamPartial();
  await openWappi({ granted: true });
  await fireEvent.changeText(screen.getByLabelText(labels.composer), 'Half a thought');
  await press(labels.suggest.devices);
  expect(apiClient.stream).toHaveBeenCalledWith(
    '/copilot/chat',
    expect.objectContaining({
      body: expect.objectContaining({ question: labels.suggest.devices }),
    }),
  );
  expect(screen.getByLabelText(labels.composer).props.value).toBe('Half a thought');
});

test('keeps a draft per conversation when switching chats', async () => {
  useServerThread();
  await openWappi({ granted: true, hasHistory: true });
  await fireEvent.changeText(screen.getByLabelText(labels.composer), 'Unsent new-chat draft');
  await press(labels.history.title);
  await press('Our bill');
  expect(await screen.findByText('The bill is higher this cycle.')).toBeTruthy();
  expect(screen.getByLabelText(labels.composer).props.value).toBe('');
  await fireEvent.changeText(screen.getByLabelText(labels.composer), 'Draft in thread');
  await press(labels.new);
  expect(screen.getByLabelText(labels.composer).props.value).toBe('Unsent new-chat draft');
});

test('deletes one conversation only after the undo window', async () => {
  jest.useFakeTimers();
  try {
    jest.mocked(apiClient.request).mockResolvedValue(undefined);
    await openWappi({ granted: true, hasHistory: true });
    await press(labels.history.title);
    await press(labels.history.delete);
    expect(screen.getByText(labels.history.deleted)).toBeTruthy();
    await press(labels.history.undo);
    await act(() => jest.advanceTimersByTimeAsync(6000));
    expect(apiClient.request).not.toHaveBeenCalled();
    expect(screen.getByText('Our bill')).toBeTruthy();
    await press(labels.history.delete);
    await act(() => jest.advanceTimersByTimeAsync(5000));
    expect(apiClient.request).toHaveBeenCalledWith(
      '/copilot/conversations/thread',
      expect.objectContaining({ method: 'DELETE' }),
    );
  } finally {
    jest.useRealTimers();
  }
});

test('requires confirmation before sending the delete-all request', async () => {
  jest.mocked(apiClient.request).mockResolvedValue(undefined);
  await openWappi({ granted: true, hasHistory: true });
  await press(labels.history.title);
  await press(labels.history.deleteAll);
  expect(apiClient.request).not.toHaveBeenCalledWith(
    '/copilot/conversations',
    expect.objectContaining({ method: 'DELETE' }),
  );
  await press(labels.history.confirmDelete);
  await waitFor(() =>
    expect(apiClient.request).toHaveBeenCalledWith(
      '/copilot/conversations',
      expect.objectContaining({ method: 'DELETE' }),
    ),
  );
});

function useServerThread() {
  const reply = {
    intent: 'usage',
    tier: 'measured',
    text: 'The bill is higher this cycle.',
    steps: [],
    sql: null,
    sources: [],
    widgets: [{ kind: 'weather', temp: 27, feels: 29, humidity: 65 }],
    followUps: [],
  };
  const at = '2026-12-05T12:00:00Z';
  const user = (id: string, content: string) => ({
    role: 'user',
    id,
    content,
    reply: null,
    feedback: null,
    created_at: at,
  });
  const assistant = (id: string, content: string) => ({
    role: 'assistant',
    id,
    content,
    reply: { ...reply, text: content },
    feedback: null,
    created_at: at,
  });
  const messages = [user('question', question), assistant('answer', reply.text)];
  jest.mocked(apiClient.request).mockImplementation(async (path, options) => {
    if (path === '/copilot/conversations/thread')
      return options.schema.parse({
        id: 'thread',
        title: null,
        pinned: false,
        updated_at: at,
        messages,
      });
    if (path === '/copilot/messages/answer/feedback') return undefined;
    throw new Error('Unexpected API request');
  });
  streamEvents([
    ['meta', { conversation_id: 'thread', message_id: 'answer' }],
    ['done', { message_id: 'answer', reply }],
  ]);
  return { reply, messages, user, assistant };
}

async function sendQuestion(text: string) {
  await fireEvent.changeText(screen.getByLabelText(labels.composer), text);
  await press(labels.send);
}

test('uses server IDs and toggles an earlier rating after a stream error', async () => {
  const { reply } = useServerThread();
  const client = await openWappi({ granted: true });
  await sendQuestion(question);
  expect(await screen.findByText(reply.text)).toBeTruthy();
  await waitFor(() =>
    expect(client.getQueryData(messagesQuery(home.id, 'thread').queryKey)).toBeDefined(),
  );
  const next = 'How can I save?';
  streamPartial();
  await sendQuestion(next);
  expect(await screen.findByText(labels.errors.network)).toBeTruthy();
  expect(apiClient.stream).toHaveBeenLastCalledWith(
    '/copilot/chat',
    expect.objectContaining({
      body: { question: next, conversation_id: 'thread', lang: 'en' },
    }),
  );
  await press(labels.feedback.good);
  await waitFor(() =>
    expect(screen.getByRole('button', { name: labels.feedback.good, selected: true })).toBeTruthy(),
  );
  expect(apiClient.request).toHaveBeenLastCalledWith(
    '/copilot/messages/answer/feedback',
    expect.objectContaining({ method: 'PUT', body: { value: 'up', share_content: false } }),
  );
  await press(labels.feedback.good);
  await waitFor(() =>
    expect(
      screen.getByRole('button', { name: labels.feedback.good, selected: false }),
    ).toBeTruthy(),
  );
  expect(apiClient.request).toHaveBeenLastCalledWith(
    '/copilot/messages/answer/feedback',
    expect.objectContaining({ method: 'PUT', body: { value: null, share_content: false } }),
  );
});

test('keeps a stopped reply in sequence when the next turn refetches from the server', async () => {
  const { messages, user, assistant, reply } = useServerThread();
  const client = await openWappi({ granted: true });
  await sendQuestion(question);
  expect(await screen.findByText(reply.text)).toBeTruthy();
  await waitFor(() =>
    expect(client.getQueryData(messagesQuery(home.id, 'thread').queryKey)).toBeDefined(),
  );
  const repeated = 'How can I save?';
  messages.push(user('stopped-question', repeated));
  const stopped = streamEvents(
    [
      ['meta', { conversation_id: 'thread', message_id: 'stopped-answer' }],
      ['token', { text: 'A partial reply' }],
    ],
    true,
  );
  await sendQuestion(repeated);
  expect(await screen.findByText(/A partial reply/)).toBeTruthy();
  await press(labels.stop);
  stopped.close();
  expect(await screen.findByText(labels.stopped)).toBeTruthy();
  await waitFor(() =>
    expect(client.getQueryData(messagesQuery(home.id, 'thread').queryKey)).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: 'stopped-question' })]),
    ),
  );
  expect(screen.getAllByText(repeated)).toHaveLength(1);

  messages.push(user('next-question', repeated), assistant('next-answer', 'Try this instead.'));
  streamEvents([
    ['meta', { conversation_id: 'thread', message_id: 'next-answer' }],
    ['done', { message_id: 'next-answer', reply: { ...reply, text: 'Try this instead.' } }],
  ]);
  await sendQuestion(repeated);
  await waitFor(() =>
    expect(client.getQueryData(messagesQuery(home.id, 'thread').queryKey)).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: 'next-answer' })]),
    ),
  );
  expect(screen.getAllByText(repeated)).toHaveLength(2);
  expect(screen.getAllByText('A partial reply')).toHaveLength(1);
  expect(screen.getAllByText('Try this instead.')).toHaveLength(1);
});

test('does not rerender an earlier widget when a token arrives', async () => {
  const widget = jest.spyOn(widgets, 'WidgetView');
  try {
    const { reply } = useServerThread();
    const client = await openWappi({ granted: true });
    await sendQuestion(question);
    expect(await screen.findByText(reply.text)).toBeTruthy();
    await waitFor(() =>
      expect(client.getQueryData(messagesQuery(home.id, 'thread').queryKey)).toBeDefined(),
    );
    const pending = streamEvents([['token', { text: 'One' }]], true);
    await sendQuestion('What now?');
    expect(await screen.findByText(/One/)).toBeTruthy();
    expect(widget).toHaveBeenCalled();
    widget.mockClear();
    await act(async () => pending.push('token', { text: ' more token' }));
    expect(await screen.findByText(/One more token/)).toBeTruthy();
    expect(widget).not.toHaveBeenCalled();
    await act(async () => pending.close());
  } finally {
    widget.mockRestore();
  }
});

test.each([
  [true, 'Answer copied'],
  [false, 'Could not copy the answer'],
])('reports the clipboard result (%s) in the snackbar', async (copied, confirmation) => {
  const { reply } = useServerThread();
  jest.mocked(Clipboard.setStringAsync).mockResolvedValueOnce(copied);
  await openWappi({ granted: true });
  await sendQuestion(question);
  expect(await screen.findByText(reply.text)).toBeTruthy();
  await press('Copy answer');
  expect(Clipboard.setStringAsync).toHaveBeenCalledWith(reply.text);
  expect(useSnackbarStore.getState().message).toBe(confirmation);
});

test('refreshes the alert watches after Wappi sets one', async () => {
  const { reply } = useServerThread();
  jest.mocked(apiClient.stream).mockReset();
  // The backend repeats every step, with its tool, in the final reply.
  const step = { tool: 'create_watch', label: 'Watching', detail: 'Bill above 500,000 VND' };
  streamEvents([
    ['meta', { conversation_id: 'thread', message_id: 'answer' }],
    ['step', step],
    ['done', { message_id: 'answer', reply: { ...reply, steps: [step] } }],
  ]);
  const client = await openWappi({ granted: true });
  const invalidate = jest.spyOn(client, 'invalidateQueries');
  await sendQuestion(question);
  await waitFor(() =>
    expect(invalidate).toHaveBeenCalledWith({ queryKey: alertsKeys.watches(home.id) }),
  );
});

test('aborts the open stream when the home changes', async () => {
  jest.useFakeTimers();
  try {
    jest.mocked(apiClient.stream).mockImplementationOnce(
      (_path, options) =>
        new Promise((_, reject) => {
          options?.signal?.addEventListener('abort', () =>
            reject(new DOMException('Aborted', 'AbortError')),
          );
        }),
    );
    const client = await openWappi({ granted: true });
    await fireEvent.changeText(screen.getByLabelText(labels.composer), question);
    await press(labels.send);
    const signal = jest.mocked(apiClient.stream).mock.calls[0][1]?.signal;
    expect(signal?.aborted).toBe(false);
    await act(async () => {
      client.setQueryData(homeQuery().queryKey, () => ({ ...home, id: 'other-home' }));
      await jest.advanceTimersByTimeAsync(1);
    });
    expect(signal?.aborted).toBe(true);
    expect(screen.queryByText(question)).toBeNull();
  } finally {
    jest.useRealTimers();
  }
});

test('asks for Wappi consent before the composer or microphone appear', async () => {
  await openWappi({ viewer: true });
  expect(screen.getByText(labels.consent.title)).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Record a question' })).toBeNull();
  expect(requestRecordingPermissionsAsync).not.toHaveBeenCalled();
});

test('shows the microphone permission error when a demo guest refuses access', async () => {
  jest.mocked(requestRecordingPermissionsAsync).mockResolvedValue({
    granted: false,
  } as Awaited<ReturnType<typeof requestRecordingPermissionsAsync>>);
  await openWappi({ viewer: true, granted: true });
  await press('Record a question');
  expect(
    await screen.findByText('Microphone access is off. Allow it in your device settings.'),
  ).toBeTruthy();
  expect(apiClient.request).not.toHaveBeenCalled();
});

test('an empty history says so, and only a search says nothing matched', async () => {
  await openWappi({ granted: true, hasHistory: false });
  await press(labels.history.title);
  expect(await screen.findByText(labels.history.none)).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText(labels.history.search), 'x');
  expect(screen.getByText(labels.history.empty)).toBeTruthy();
});

test('the send button shows only once there is something to send', async () => {
  await openWappi({ granted: true, hasHistory: false });
  const composer = await screen.findByLabelText(labels.composer);
  expect(screen.queryByRole('button', { name: labels.send })).toBeNull();
  await fireEvent.changeText(composer, 'Hello');
  expect(screen.getByRole('button', { name: labels.send })).toBeTruthy();
});
