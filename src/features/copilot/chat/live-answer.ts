import type { AssistantMessage } from '@/features/copilot/schemas';

export function createLiveAnswer() {
  const listeners = new Set<() => void>();
  let snapshot: AssistantMessage | undefined;
  let pending: AssistantMessage | undefined;
  let frame: number | undefined;

  function flush() {
    frame = undefined;
    if (snapshot === pending) return;
    snapshot = pending;
    for (const notify of listeners) notify();
  }

  return {
    subscribe(notify: () => void) {
      listeners.add(notify);
      return () => {
        listeners.delete(notify);
      };
    },
    getSnapshot: () => snapshot,
    write(answer: AssistantMessage | undefined, batch = false) {
      pending = answer;
      if (batch) {
        frame ??= requestAnimationFrame(flush);
      } else {
        if (frame !== undefined) cancelAnimationFrame(frame);
        flush();
      }
    },
  };
}

export type LiveAnswer = ReturnType<typeof createLiveAnswer>;
