import { act, renderHook } from '@testing-library/react-native';

import {
  selectCopilotActiveId,
  selectCopilotDraft,
  useCopilotThreadStore,
} from '@/stores/copilot-thread-store';

beforeEach(() => {
  useCopilotThreadStore.getState().reset();
});

test('preserves drafts per conversation and moves the new-chat draft when the server assigns an ID', () => {
  const store = useCopilotThreadStore.getState();
  store.setDraft('home-1', null, 'Question in new chat');
  store.setActive('home-1', 'thread-b');
  expect(selectCopilotDraft('home-1', 'thread-b')(useCopilotThreadStore.getState())).toBe('');
  store.setDraft('home-1', 'thread-b', 'Draft B');
  store.setActive('home-1', null);
  expect(selectCopilotDraft('home-1', null)(useCopilotThreadStore.getState())).toBe(
    'Question in new chat',
  );

  store.assignNewThread('home-1', 'thread-a');
  expect(selectCopilotActiveId('home-1')(useCopilotThreadStore.getState())).toBe('thread-a');
  expect(selectCopilotDraft('home-1', 'thread-a')(useCopilotThreadStore.getState())).toBe(
    'Question in new chat',
  );
  expect(selectCopilotDraft('home-1', null)(useCopilotThreadStore.getState())).toBe('');
  expect(selectCopilotDraft('home-1', 'thread-b')(useCopilotThreadStore.getState())).toBe(
    'Draft B',
  );
});

test('shares the active conversation ID via Zustand selectors and clears cleanly', async () => {
  const { result } = await renderHook(() => useCopilotThreadStore(selectCopilotActiveId('home-1')));
  expect(result.current).toBeNull();

  await act(() => {
    useCopilotThreadStore.getState().setActive('home-1', 'voice-thread');
  });
  expect(result.current).toBe('voice-thread');
  expect(selectCopilotActiveId('home-2')(useCopilotThreadStore.getState())).toBeNull();

  await act(() => {
    useCopilotThreadStore.getState().clearDraft('home-1', 'voice-thread');
    useCopilotThreadStore.getState().reset();
  });
  expect(result.current).toBeNull();
});
