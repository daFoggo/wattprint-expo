import '@/test/wappi-mocks';

import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';

import { rawAction } from '@/test/action-fixtures';
import {
  openWappi,
  press,
  question,
  sendQuestion,
  streamEvents,
  streamPartial,
  useServerThread,
} from '@/test/wappi-screen';
import { alertsKeys } from '@/features/alerts/queries';
import { messagesQuery } from '@/features/copilot/queries';
import { home } from '@/test/fixtures/household';
import { homeQuery } from '@/features/household/queries';
import labels from '@/i18n/locales/areas/wappi.en.json';
import { apiClient } from '@/lib/auth/session';
import { ApiError } from '@/lib/errors';
import * as widgets from '@/screens/wappi/components/widgets/widget-view';
import { usePreferencesStore } from '@/stores/preferences-store';
import { useSnackbarStore } from '@/stores/snackbar-store';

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
      body: {
        question: next,
        conversation_id: 'thread',
        lang: 'en',
        capabilities: ['actions_v1'],
      },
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

test('releases the clipboard indicator timer when leaving the thread', async () => {
  const start = jest.spyOn(global, 'setTimeout');
  const clear = jest.spyOn(global, 'clearTimeout');
  try {
    const { reply } = useServerThread();
    jest.mocked(Clipboard.setStringAsync).mockResolvedValueOnce(true);
    await openWappi({ granted: true });
    await sendQuestion(question);
    expect(await screen.findByText(reply.text)).toBeTruthy();
    start.mockClear();
    await press('Copy answer');
    const timerIndex = start.mock.calls.findIndex(([, delay]) => delay === 2000);
    expect(timerIndex).toBeGreaterThanOrEqual(0);
    const timer = start.mock.results[timerIndex].value;
    await press(labels.new);
    expect(clear).toHaveBeenCalledWith(timer);
  } finally {
    start.mockRestore();
    clear.mockRestore();
  }
});

test('keeps earlier widgets mounted without rerendering them when a new turn starts', async () => {
  const widget = jest.spyOn(widgets, 'WidgetView');
  try {
    const { reply } = useServerThread();
    const client = await openWappi({ granted: true });
    await sendQuestion(question);
    expect(await screen.findByText(reply.text)).toBeTruthy();
    await waitFor(() =>
      expect(client.getQueryData(messagesQuery(home.id, 'thread').queryKey)).toBeDefined(),
    );
    const pending = streamEvents([['token', { text: 'New turn' }]], true);
    widget.mockClear();
    await sendQuestion('What now?');
    expect(await screen.findByText(/New turn/)).toBeTruthy();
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

test('a proposal becomes a card; confirm runs after done and refreshes the alert watches', async () => {
  const proposal = { ...rawAction, expires_at: new Date(Date.now() + 600_000).toISOString() };
  const { reply, messages } = useServerThread();
  // The stored answer (what a reload or the refetch after `done` reads) carries the proposal.
  Object.assign(messages[1], { reply: { ...reply, actions: [proposal] } });
  jest.mocked(apiClient.stream).mockReset();
  const stream = streamEvents(
    [
      ['meta', { conversation_id: 'thread', message_id: 'answer' }],
      ['action_proposal', proposal],
    ],
    true,
  );
  const client = await openWappi({ granted: true });
  const invalidate = jest.spyOn(client, 'invalidateQueries');
  await sendQuestion(question);
  const confirm = await screen.findByRole('button', { name: labels.action.confirm });
  expect(confirm.props.accessibilityState).toMatchObject({ disabled: true });
  await act(async () => {
    stream.push('done', {
      message_id: 'answer',
      reply: { ...reply, actions: [proposal], ui_commands: [] },
    });
    stream.close();
  });
  await waitFor(() =>
    expect(
      screen.getByRole('button', { name: labels.action.confirm }).props.accessibilityState,
    ).not.toMatchObject({ disabled: true }),
  );
  jest.mocked(apiClient.request).mockImplementationOnce(async (_path, options) =>
    options.schema.parse({
      id: rawAction.id,
      status: 'succeeded',
      resources: ['watches'],
      target: { key: 'alerts', params: { watch: rawAction.id } },
      undo: { until: '2099-01-01T00:00:00+07:00' },
    }),
  );
  await press(labels.action.confirm);
  await waitFor(() =>
    expect(invalidate).toHaveBeenCalledWith({ queryKey: alertsKeys.watches(home.id) }),
  );
  expect(apiClient.request).toHaveBeenCalledWith(
    `/copilot/actions/${rawAction.id}/confirm`,
    expect.objectContaining({ method: 'POST' }),
  );
  expect(await screen.findByText(labels.action.status.succeeded)).toBeTruthy();
});

test('a refused confirm shows the server reason, not "did not reach the server"', async () => {
  const proposal = { ...rawAction, expires_at: new Date(Date.now() + 600_000).toISOString() };
  const { reply, messages } = useServerThread();
  Object.assign(messages[1], { reply: { ...reply, actions: [proposal] } });
  jest.mocked(apiClient.stream).mockReset();
  const stream = streamEvents(
    [
      ['meta', { conversation_id: 'thread', message_id: 'answer' }],
      ['action_proposal', proposal],
    ],
    true,
  );
  await openWappi({ granted: true });
  await sendQuestion(question);
  await screen.findByRole('button', { name: labels.action.confirm });
  await act(async () => {
    stream.push('done', {
      message_id: 'answer',
      reply: { ...reply, actions: [proposal], ui_commands: [] },
    });
    stream.close();
  });
  jest
    .mocked(apiClient.request)
    .mockRejectedValueOnce(new ApiError(409, 'gone', { code: 'action_conflict' }));
  await waitFor(() =>
    expect(
      screen.getByRole('button', { name: labels.action.confirm }).props.accessibilityState,
    ).not.toMatchObject({ disabled: true }),
  );
  await press(labels.action.confirm);
  expect(await screen.findByText(labels.action.errors.action_conflict)).toBeTruthy();
  expect(screen.queryByText(labels.action.errors.request)).toBeNull();
});

test('a ui_command switches the theme after done and offers undo', async () => {
  const { reply } = useServerThread();
  jest.mocked(apiClient.stream).mockReset();
  const command = { id: rawAction.id, kind: 'set_theme', value: 'dark', auto: false };
  streamEvents([
    ['meta', { conversation_id: 'thread', message_id: 'answer' }],
    ['ui_command', command],
    ['done', { message_id: 'answer', reply: { ...reply, ui_commands: [command] } }],
  ]);
  usePreferencesStore.setState({ theme: 'light' });
  await openWappi({ granted: true });
  await sendQuestion(question);
  await waitFor(() => expect(usePreferencesStore.getState().theme).toBe('dark'));
  expect(useSnackbarStore.getState().action?.label).toBe(labels.action.undo);
  useSnackbarStore.getState().action?.onPress();
  expect(usePreferencesStore.getState().theme).toBe('light');
});

test('a lone auto navigate opens its page after done', async () => {
  const { reply } = useServerThread();
  jest.mocked(apiClient.stream).mockReset();
  const command = {
    id: rawAction.id,
    kind: 'navigate',
    target: { key: 'bill', params: {} },
    auto: true,
  };
  streamEvents([
    ['meta', { conversation_id: 'thread', message_id: 'answer' }],
    ['done', { message_id: 'answer', reply: { ...reply, ui_commands: [command] } }],
  ]);
  await openWappi({ granted: true });
  await sendQuestion(question);
  await waitFor(() => expect(router.push).toHaveBeenCalledWith('/money'));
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
