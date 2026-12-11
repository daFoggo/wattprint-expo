// The same faces as the web dashboard (wattprint-nextjs features/copilot/moods.ts), named by what happens in the app.
import type { AssistantMessage } from '@/features/copilot/schemas';

export const MOODS = {
  idle: 'idle',
  greeting: 'playful',
  thinking: 'curious',
  working: 'working',
  writing: 'streaming',
  stopped: 'bored',
  failed: 'failed',
  tired: 'drowsy',
  liked: 'approving',
  disliked: 'sad',
  listening: 'listening',
  transcribing: 'listening',
  speaking: 'humming',
} as const;

// A one-off beat when Wappi changes to a state; states without a line just play.
export const GESTURES: Partial<Record<string, 'nod' | 'spin' | 'bounce'>> = {
  [MOODS.liked]: 'nod',
  [MOODS.greeting]: 'bounce',
  surprised: 'bounce',
  excited: 'bounce',
};

const TOOL_STATES: Record<string, string> = {
  devices_breakdown: 'controlling',
  alerts: 'surprised',
  standby: 'suspicious',
  current_bill: 'computing',
  bill_forecast: 'computing',
  compare_periods: 'working',
  bill_history: 'reading',
  cohort: 'reading',
  weather: 'excited',
  query_data: 'coding',
  propose_plan: 'running',
};

export function answerState(m: AssistantMessage): string {
  switch (m.phase) {
    case 'thinking':
      return MOODS.thinking;
    case 'working':
      return TOOL_STATES[m.steps.at(-1)?.tool ?? ''] ?? MOODS.working;
    case 'streaming':
      return MOODS.writing;
    case 'stopped':
      return MOODS.stopped;
    case 'error':
      return m.error === 'copilot_rate_limited' ? MOODS.tired : MOODS.failed;
    case 'done':
      if (m.feedback === 'up') return MOODS.liked;
      return m.feedback === 'down' ? MOODS.disliked : MOODS.idle;
  }
}
