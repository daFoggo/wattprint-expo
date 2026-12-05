import { useIsMutating, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { conversationsQuery, copilotKeys } from '@/features/copilot/queries';
import { chatId, replyTo } from '@/features/copilot/replies';
import type { Conversation, Message } from '@/features/copilot/schemas';

export function useChat(conversationId: string) {
  const queryClient = useQueryClient();
  const { data } = useQuery(conversationsQuery());
  const key = copilotKeys.conversations();
  const replyKey = copilotKeys.threadReply(conversationId);
  const isReplying = useIsMutating({ mutationKey: replyKey }) > 0;
  const { mutate } = useMutation({
    mutationKey: replyKey,
    networkMode: 'always',
    mutationFn: async ({ id, text }: { id: string; text: string }) => {
      await new Promise<void>((resolve) => setTimeout(resolve, 800));
      return { id, answer: replyTo(text) };
    },
    onSuccess: ({ id, answer }) => {
      queryClient.setQueryData<Conversation[]>(key, (current) =>
        current?.map((thread) =>
          thread.id === id
            ? { ...thread, updatedAt: answer.at, messages: [...thread.messages, answer] }
            : thread,
        ),
      );
    },
  });

  function send(value: string) {
    const text = value.trim();
    if (!text || queryClient.isMutating({ mutationKey: replyKey })) return;
    const at = new Date().toISOString();
    const message: Message = { id: chatId(), role: 'user', text, at, widgets: [], feedback: null };
    queryClient.setQueryData<Conversation[]>(key, (current = []) => {
      if (current.some((thread) => thread.id === conversationId)) {
        return current.map((thread) =>
          thread.id === conversationId
            ? { ...thread, updatedAt: at, messages: [...thread.messages, message] }
            : thread,
        );
      }
      return [
        { id: conversationId, title: text, pinned: false, updatedAt: at, messages: [message] },
        ...current,
      ];
    });
    mutate({ id: conversationId, text });
  }

  return {
    messages: data?.find(({ id }) => id === conversationId)?.messages ?? [],
    send,
    isReplying,
  };
}
