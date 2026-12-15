import { usePushPromptStore } from '@/stores/push-prompt-store';

describe('push prompt store', () => {
  beforeEach(() => {
    usePushPromptStore.getState().reset();
  });

  it('starts closed and toggles pending via request, dismiss and reset', () => {
    expect(usePushPromptStore.getState().pending).toBe(false);

    usePushPromptStore.getState().request();
    expect(usePushPromptStore.getState().pending).toBe(true);

    usePushPromptStore.getState().dismiss();
    expect(usePushPromptStore.getState().pending).toBe(false);

    usePushPromptStore.getState().request();
    usePushPromptStore.getState().reset();
    expect(usePushPromptStore.getState().pending).toBe(false);
  });
});
