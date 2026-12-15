import type { AssistantMessage } from '@/features/copilot/schemas';
import { answerState } from '@/features/copilot/chat/moods';

const answer = (patch: Partial<AssistantMessage>) =>
  answerState({ phase: 'done', steps: [], feedback: null, ...patch } as AssistantMessage);

test('names the same face as the web for each point of an answer', () => {
  expect(answer({ phase: 'thinking' })).toBe('curious');
  expect(answer({ phase: 'working' })).toBe('working');
  expect(answer({ phase: 'working', steps: [{ tool: 'alerts', label: 'x', detail: '' }] })).toBe(
    'surprised',
  );
  expect(answer({ phase: 'streaming' })).toBe('streaming');
  expect(answer({ phase: 'stopped' })).toBe('bored');
  expect(answer({ phase: 'error' })).toBe('failed');
  expect(answer({ phase: 'error', error: 'copilot_rate_limited' })).toBe('drowsy');
  expect(answer({})).toBe('idle');
  expect(answer({ feedback: 'up' })).toBe('approving');
  expect(answer({ feedback: 'down' })).toBe('sad');
});
