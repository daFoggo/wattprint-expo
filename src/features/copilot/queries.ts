import { queryOptions } from '@tanstack/react-query';

import { mockResponse } from '@/lib/mock';

import { conversations } from './mock-data';

export const copilotKeys = {
  conversations: () => ['copilot', 'conversations'] as const,
  reply: () => ['copilot', 'reply'] as const,
  threadReply: (id: string) => [...copilotKeys.reply(), id] as const,
};

export const conversationsQuery = () =>
  queryOptions({
    queryKey: copilotKeys.conversations(),
    queryFn: () => mockResponse((scenario) => (scenario === 'empty' ? [] : conversations)),
    // Mock sends and edits only live in the per-session query cache.
    staleTime: Infinity,
    gcTime: Infinity,
  });
