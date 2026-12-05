import { useIsMutating, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { copilotKeys } from '@/features/copilot/queries';
import { chatId } from '@/features/copilot/replies';
import type { Conversation, Message } from '@/features/copilot/schemas';

export function useConversationHistory(conversations: Conversation[]) {
  const client = useQueryClient();
  const replying = useIsMutating({ mutationKey: copilotKeys.reply() }) > 0;
  const [draftId] = useState(chatId);
  const [selected, setSelected] = useState<string>();
  const id = selected ?? conversations[0]?.id ?? draftId;
  const [removed, setRemoved] = useState<{
    thread: Conversation;
    deadline: number;
    replacement?: string;
  }>();

  useEffect(() => {
    if (!removed) return;
    const timer = setTimeout(
      () => setRemoved(undefined),
      Math.max(0, removed.deadline - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [removed]);

  function updateAll(update: (threads: Conversation[]) => Conversation[]) {
    client.setQueryData<Conversation[]>(
      copilotKeys.conversations(),
      (threads) => threads && update(threads),
    );
  }

  function updateThread(threadId: string, update: (thread: Conversation) => Conversation) {
    updateAll((threads) =>
      threads.map((thread) => (thread.id === threadId ? update(thread) : thread)),
    );
  }

  function remove(threadId: string) {
    if (client.isMutating({ mutationKey: copilotKeys.reply() })) return;
    const thread = conversations.find((item) => item.id === threadId);
    if (!thread) return;
    const replacement = threadId === id ? chatId() : undefined;
    if (replacement) setSelected(replacement);
    setRemoved({ thread, deadline: Date.now() + 5000, replacement });
    updateAll((threads) => threads.filter((item) => item.id !== threadId));
  }

  function restore() {
    if (!removed || Date.now() >= removed.deadline) return;
    updateAll((threads) => [...threads, removed.thread]);
    setSelected((current) => (current === removed.replacement ? removed.thread.id : current));
    setRemoved(undefined);
  }

  return {
    id,
    open: setSelected,
    newThread: () => setSelected(chatId()),
    edit: {
      rename: (threadId: string, title: string) =>
        updateThread(threadId, (thread) => ({ ...thread, title })),
      pin: (threadId: string) =>
        updateThread(threadId, (thread) => ({ ...thread, pinned: !thread.pinned })),
      delete: replying ? undefined : remove,
    },
    undo: removed ? restore : undefined,
    updateMessage: (messageId: string, update: (message: Message) => Message) =>
      updateThread(id, (thread) => ({
        ...thread,
        messages: thread.messages.map((message) =>
          message.id === messageId ? update(message) : message,
        ),
      })),
  };
}
