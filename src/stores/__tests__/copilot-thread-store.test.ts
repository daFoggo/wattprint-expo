import { createCopilotThreadStore } from '@/stores/copilot-thread-store';

test('preserves drafts per conversation and moves the new-chat draft when the server assigns an ID', () => {
  const store = createCopilotThreadStore();
  store.setDraft('home-1', null, 'Question in new chat');
  store.setActive('home-1', 'thread-b');
  expect(store.getDraft('home-1', 'thread-b')).toBe('');
  store.setDraft('home-1', 'thread-b', 'Draft B');
  store.setActive('home-1', null);
  expect(store.getDraft('home-1', null)).toBe('Question in new chat');

  store.assignNewThread('home-1', 'thread-a');
  expect(store.getActive('home-1')).toBe('thread-a');
  expect(store.getDraft('home-1', 'thread-a')).toBe('Question in new chat');
  expect(store.getDraft('home-1', null)).toBe('');
  expect(store.getDraft('home-1', 'thread-b')).toBe('Draft B');
});

test('shares the active conversation ID between screens per home and clears cleanly', () => {
  const store = createCopilotThreadStore();
  store.setActive('home-1', 'voice-thread');
  expect(store.getActive('home-1')).toBe('voice-thread');
  expect(store.getActive('home-2')).toBeNull();
  store.clearDraft('home-1', 'voice-thread');
  store.reset();
  expect(store.getActive('home-1')).toBeNull();
});
