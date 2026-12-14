// The same faces as the web dashboard (wattprint-nextjs features/copilot/moods.ts), named by what happens in the app.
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
