import { apiClient } from '@/lib/auth/session';
import { ContractError } from '@/lib/errors';
import {
  classifyReply,
  readAnswer,
  speakPart,
  streamChat,
  verdictSchema,
} from '@/features/copilot/api';

jest.mock('@/lib/auth/session', () => ({ apiClient: { stream: jest.fn(), request: jest.fn() } }));

test.each([
  ['text/html', new Uint8Array([1]), 'Expected MP3 audio'],
  ['audio/mpeg-other', new Uint8Array([1]), 'Expected MP3 audio'],
  ['audio/mpeg', new Uint8Array(), 'Empty MP3 audio'],
])('rejects an invalid MP3 response with content type %s', async (type, bytes, message) => {
  const cancel = jest.fn(async () => {});
  jest.mocked(apiClient.stream).mockResolvedValue({
    headers: new Headers({ 'Content-Type': type }),
    bytes: async () => bytes,
    body: { cancel },
  } as unknown as Awaited<ReturnType<typeof apiClient.stream>>);
  const signal = new AbortController().signal;
  await expect(speakPart('This bill', 'en', signal)).rejects.toThrow(
    new ContractError(message, []),
  );
  await expect(readAnswer('answer', 'vi', signal)).rejects.toThrow(new ContractError(message, []));
  expect(cancel).toHaveBeenCalledTimes(type === 'audio/mpeg' ? 0 : 2);
});

test('streamChat sends the capabilities it was given', async () => {
  const stream = jest.mocked(apiClient.stream).mockResolvedValue({
    headers: new Headers({ 'Content-Type': 'text/event-stream' }),
    body: new ReadableStream(),
  } as unknown as Awaited<ReturnType<typeof apiClient.stream>>);
  const signal = new AbortController().signal;
  await streamChat('hi', null, 'en', signal, ['actions_v1']);
  expect(stream.mock.lastCall?.[1]?.body).toMatchObject({ capabilities: ['actions_v1'] });
  await streamChat('hi', null, 'en', signal);
  expect(stream.mock.lastCall?.[1]?.body).toMatchObject({ capabilities: [] });
});

test('classifyReply posts the transcript and card id and reads the verdict', async () => {
  const request = jest
    .fn()
    .mockResolvedValue({ label: 'modify', confidence: 0.9, modifyHint: '800k' });
  (apiClient as unknown as { request: unknown }).request = request;
  const signal = new AbortController().signal;
  const verdict = await classifyReply('make it 800k', 'a1', 'en', signal);
  expect(verdict).toEqual({ label: 'modify', confidence: 0.9, modifyHint: '800k' });
  expect(request).toHaveBeenCalledWith(
    '/copilot/voice/classify-reply',
    expect.objectContaining({
      method: 'POST',
      body: { transcript: 'make it 800k', action_id: 'a1', locale: 'en' },
    }),
  );
});

test('the classify schema maps modify_hint and rejects an unknown label', () => {
  expect(verdictSchema.parse({ label: 'cancel', confidence: 1, modify_hint: null })).toEqual({
    label: 'cancel',
    confidence: 1,
    modifyHint: null,
  });
  expect(verdictSchema.safeParse({ label: 'run_it', confidence: 1 }).success).toBe(false);
});
