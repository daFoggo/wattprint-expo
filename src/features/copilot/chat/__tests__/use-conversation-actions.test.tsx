import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { deleteConversations } from '@/features/copilot/api';
import { createTestQueryClient } from '@/test/render';
import { UNDO_MS, useConversationActions } from '@/features/copilot/chat/use-conversation-actions';

jest.mock('@/features/copilot/api', () => ({
  deleteConversations: jest.fn(),
  patchConversation: jest.fn(),
  rateMessage: jest.fn(),
}));

it('clears every deleted chat from the undo list, even when deletes overlap', async () => {
  jest.useFakeTimers();
  const settle: (() => void)[] = [];
  jest
    .mocked(deleteConversations)
    .mockImplementation(
      () => new Promise<undefined>((resolve) => settle.push(() => resolve(undefined))),
    );
  const client = createTestQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const { result } = await renderHook(() => useConversationActions('h'), { wrapper });

  await act(async () => result.current.deleteLater('a'));
  await act(async () => jest.advanceTimersByTime(UNDO_MS));
  await act(async () => result.current.deleteLater('b'));
  await act(async () => jest.advanceTimersByTime(UNDO_MS));
  await act(async () => settle.forEach((done) => done()));

  await waitFor(() => expect(result.current.deleting.size).toBe(0));
  jest.useRealTimers();
});
