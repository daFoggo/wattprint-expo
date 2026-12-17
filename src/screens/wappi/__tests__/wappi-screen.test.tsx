import '@/test/wappi-mocks';

import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { requestRecordingPermissionsAsync } from 'expo-audio';

import {
  openWappi,
  press,
  question,
  streamEvents,
  streamPartial,
  useServerThread,
} from '@/test/wappi-screen';
import labels from '@/i18n/locales/areas/wappi.en.json';
import { apiClient } from '@/lib/auth/session';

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
        body: { question, conversation_id: null, lang: 'en', capabilities: ['actions_v1'] },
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
      body: {
        question: 'Email me at [email]',
        conversation_id: null,
        lang: 'en',
        capabilities: ['actions_v1'],
      },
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

test('opens the conversation named by a notification deep link', async () => {
  useServerThread();
  await openWappi({ granted: true, linkedConversation: 'thread' });
  expect(await screen.findByText('The bill is higher this cycle.')).toBeTruthy();
});
