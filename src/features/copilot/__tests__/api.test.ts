import { apiClient } from '@/lib/auth/session';
import { ContractError } from '@/lib/errors';
import { readAnswer, speakPart } from '@/features/copilot/api';

jest.mock('@/lib/auth/session', () => ({ apiClient: { stream: jest.fn() } }));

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
