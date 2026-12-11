import { create } from 'zustand';

type PushPromptState = {
  pending: boolean;
  request: () => void;
  dismiss: () => void;
  reset: () => void;
};

export const usePushPromptStore = create<PushPromptState>()((set, _get, store) => ({
  pending: false,
  request: () => set({ pending: true }),
  dismiss: () => set({ pending: false }),
  reset: () => set(store.getInitialState()),
}));
