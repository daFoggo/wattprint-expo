import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { streamChat } from '@/features/copilot/api';
import { copilotKeys } from '@/features/copilot/queries';
import { createTestQueryClient } from '@/test/render';
import { useChat } from '@/features/copilot/chat/use-chat';

jest.mock('@/features/copilot/api', () => ({
  streamChat: jest.fn(),
  fetchMessages: jest.fn(() => new Promise(() => {})),
}));

const question = 'Vì sao tiền điện kỳ này cao hơn kỳ trước?';

it('shows a new question once after the server stores it, while the answer is still coming', async () => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  jest.mocked(streamChat).mockResolvedValue(
    (async function* () {
      yield { event: 'meta', data: { conversation_id: 'c1' } };
      await held;
    })() as unknown as Awaited<ReturnType<typeof streamChat>>,
  );
  const client = createTestQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  let id: string | null = null;
  const { result, rerender } = await renderHook(
    () => useChat('h', id, (next) => (id = next), { consentRequired: jest.fn() }),
    { wrapper },
  );

  await act(async () => {
    void result.current.send(question, 'vi');
  });
  await waitFor(() => expect(id).toBe('c1'));
  // The thread refetch returns the stored question before the answer is stored.
  client.setQueryData(copilotKeys.thread('h', 'c1'), [{ role: 'user', id: 'q1', text: question }]);
  await rerender({});

  const users = result.current.messages.filter((row) => row.role === 'user');
  expect(users).toHaveLength(1);
  expect(result.current.messages.map((row) => row.role)).toEqual(['user', 'assistant']);
  await act(async () => release());
});
