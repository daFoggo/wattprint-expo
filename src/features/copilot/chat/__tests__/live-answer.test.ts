import type { AssistantMessage } from '@/features/copilot/schemas';
import { createLiveAnswer } from '@/features/copilot/chat/live-answer';

test('batches tokens, delivers done immediately, and cancels a stale frame', () => {
  jest.useFakeTimers();
  try {
    const live = createLiveAnswer();
    const base: AssistantMessage = {
      role: 'assistant',
      id: 'answer',
      phase: 'streaming',
      steps: [],
      text: '',
      feedback: null,
    };
    const seen: (AssistantMessage | undefined)[] = [];
    const unsubscribe = live.subscribe(() => seen.push(live.getSnapshot()));
    live.write({ ...base, text: 'a' }, true);
    live.write({ ...base, text: 'ab' }, true);
    expect(seen).toEqual([]);
    jest.advanceTimersByTime(16);
    expect(seen.map((item) => item?.text)).toEqual(['ab']);
    live.write({ ...base, text: 'abc' }, true);
    live.write({ ...base, phase: 'done', text: 'final' });
    jest.advanceTimersByTime(16);
    expect(seen.map((item) => item?.text)).toEqual(['ab', 'final']);
    live.write({ ...base, text: 'late' }, true);
    live.write(undefined);
    jest.advanceTimersByTime(16);
    expect(live.getSnapshot()).toBeUndefined();
    unsubscribe();
  } finally {
    jest.useRealTimers();
  }
});
