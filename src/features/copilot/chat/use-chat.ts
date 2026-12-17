import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { streamChat } from '@/features/copilot/api';
import { createLiveAnswer } from '@/features/copilot/chat/live-answer';
import { applyEvent } from '@/features/copilot/chat/stream';
import { copilotKeys, messagesQuery } from '@/features/copilot/queries';
import type { AssistantMessage, Message, Rating, UserMessage } from '@/features/copilot/schemas';
import { errorCode, NetworkError } from '@/lib/errors';

type Turn = {
  after?: string;
  accepted: boolean;
  question: UserMessage;
  answer: AssistantMessage;
};
const empty: Message[] = [];

function mergeMessages(stored: Message[], storedIds: ReadonlySet<string>, turns: Turn[]) {
  if (turns.every(({ answer }) => storedIds.has(answer.id))) return stored;
  const rows = [...stored];
  let next = 0;
  for (const { after, accepted, question, answer } of turns) {
    if (storedIds.has(answer.id)) {
      next = rows.findIndex((row) => row.id === answer.id) + 1;
      continue;
    }
    const start = Math.max(next, rows.findIndex((row) => row.id === after) + 1);
    // SSE confirms the user row is stored but only gives us the answer ID.
    const questionIndex = accepted
      ? rows.findIndex(
          (row, index) => index >= start && row.role === 'user' && row.text === question.text,
        )
      : -1;
    if (questionIndex === -1) {
      rows.splice(start, 0, question, answer);
      next = start + 2;
    } else {
      rows.splice(questionIndex + 1, 0, answer);
      next = questionIndex + 2;
    }
  }
  return rows;
}

export function useChat(
  homeId: string,
  id: string | null,
  select: (id: string) => void,
  on: {
    /** The backend refused for lack of Wappi consent. */
    consentRequired: () => void;
    /** A reply finished; used to refresh what the tools changed (alerts set by Wappi). */
    done?: (answer: AssistantMessage) => void;
  },
  enabled = true,
) {
  const client = useQueryClient();
  const detail = useQuery({ ...messagesQuery(homeId, id), enabled });
  const [turns, setTurns] = useState<Turn[]>([]);
  const [live] = useState(createLiveAnswer);
  const sequence = useRef(0);
  const active = useRef<AbortController | null>(null);
  const stopActive = useRef<(() => void) | null>(null);
  const mounted = useRef(false);

  useLayoutEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      active.current?.abort();
      active.current = null;
      live.write(undefined);
    };
  }, [live]);

  const stored = detail.data ?? empty;
  const storedIds = useMemo(() => new Set(stored.map((row) => row.id)), [stored]);
  const messages = useMemo(
    () => mergeMessages(stored, storedIds, turns),
    [stored, storedIds, turns],
  );
  const turn = turns.at(-1);
  const isReplying =
    turn?.answer.phase === 'thinking' ||
    turn?.answer.phase === 'working' ||
    turn?.answer.phase === 'streaming';

  function refresh(threadId: string | null) {
    if (!threadId) return;
    void client.invalidateQueries({ queryKey: copilotKeys.conversations(homeId) });
    void client.invalidateQueries({ queryKey: copilotKeys.thread(homeId, threadId) });
  }

  async function send(text: string, lang: 'en' | 'vi', retry = false) {
    if (!mounted.current || active.current) return;
    const controller = new AbortController();
    active.current = controller;
    let threadId = id;
    const question: UserMessage = { role: 'user', id: `question-${++sequence.current}`, text };
    const previous = messages.at(retry ? -2 : -1);
    const after = retry && previous && !storedIds.has(previous.id) ? turn?.after : previous?.id;
    let accepted = false;
    let answer: AssistantMessage = {
      id: `answer-${question.id}`,
      role: 'assistant',
      phase: 'thinking',
      text: '',
      steps: [],
      feedback: null,
      startedAt: Date.now(),
    };
    const initial = { question, answer, after, accepted };
    live.write(answer);
    setTurns((current) => [
      ...(retry ? current.slice(0, -1) : current).filter(({ answer }) => !storedIds.has(answer.id)),
      initial,
    ]);

    function finish(answer: AssistantMessage) {
      const next = { question, answer, after, accepted };
      setTurns((current) => [...current.slice(0, -1), next]);
      live.write(answer);
    }
    stopActive.current = () => {
      controller.abort();
      active.current = null;
      finish({ ...answer, phase: 'stopped' });
      refresh(threadId);
    };

    try {
      const events = await streamChat(text, threadId, lang, controller.signal, ['actions_v1']);
      for await (const event of events) {
        if (active.current !== controller) return;
        if (event.event === 'meta') {
          threadId = event.data.conversationId;
          accepted = true;
          select(threadId);
        }
        answer = applyEvent(answer, event);
        if (event.event === 'done' || event.event === 'error') {
          finish(answer);
          if (answer.error === 'consent_required') on.consentRequired();
          if (answer.phase === 'done') on.done?.(answer);
        } else {
          // The stored question is now on the server: let the merge match it (tokens stay in `live`).
          if (event.event === 'meta') {
            const next = { question, answer, after, accepted };
            setTurns((current) => [...current.slice(0, -1), next]);
          }
          live.write(answer, event.event === 'token');
        }
      }
    } catch (error) {
      if (active.current !== controller) return;
      const code = error instanceof NetworkError ? 'network' : (errorCode(error) ?? 'other');
      finish({
        ...answer,
        phase: 'error',
        error: code,
      });
      if (code === 'consent_required') on.consentRequired();
    } finally {
      if (active.current === controller) {
        active.current = null;
        stopActive.current = null;
        refresh(threadId);
      }
    }
  }

  const clear = useCallback(() => {
    active.current?.abort();
    active.current = null;
    stopActive.current = null;
    live.write(undefined);
    setTurns([]);
  }, [live]);

  function stop() {
    stopActive.current?.();
    stopActive.current = null;
  }

  const updateRating = useCallback(
    (messageId: string, feedback: Rating) => {
      setTurns((current) =>
        current.map((turn) =>
          turn.answer.id === messageId ? { ...turn, answer: { ...turn.answer, feedback } } : turn,
        ),
      );
      client.setQueryData<Message[]>(copilotKeys.thread(homeId, id), (rows) =>
        rows?.map((row) =>
          row.role === 'assistant' && row.id === messageId ? { ...row, feedback } : row,
        ),
      );
    },
    [client, homeId, id],
  );

  return {
    detail,
    live,
    messages,
    send,
    isReplying,
    stop,
    clear,
    updateRating,
    failedQuestion:
      turn?.answer.phase === 'error' && !storedIds.has(turn.answer.id)
        ? turn.question.text
        : undefined,
    acceptedFailedQuestion: Boolean(turn?.accepted),
  };
}
