import { create } from 'zustand';

type HomeState = {
  activeId: string | null;
  drafts: Record<string, string>;
};

const emptyHome: HomeState = { activeId: null, drafts: {} };

export type CopilotThreadState = {
  homes: Record<string, HomeState>;
  setActive: (homeId: string, activeId: string | null) => void;
  setDraft: (homeId: string, threadId: string | null, value: string) => void;
  clearDraft: (homeId: string, threadId: string | null) => void;
  assignNewThread: (homeId: string, assignedId: string) => void;
  reset: () => void;
};

export const selectCopilotActiveId =
  (homeId: string) =>
  (state: CopilotThreadState): string | null =>
    state.homes[homeId]?.activeId ?? null;

export const selectCopilotDraft =
  (homeId: string, threadId: string | null) =>
  (state: CopilotThreadState): string =>
    state.homes[homeId]?.drafts[threadId ?? ''] ?? '';

export const useCopilotThreadStore = create<CopilotThreadState>((set) => ({
  homes: {},
  setActive: (homeId, activeId) =>
    set((state) => {
      const current = state.homes[homeId] ?? emptyHome;
      if (current.activeId === activeId) return state;
      return { homes: { ...state.homes, [homeId]: { ...current, activeId } } };
    }),
  setDraft: (homeId, threadId, value) =>
    set((state) => {
      const key = threadId ?? '';
      const current = state.homes[homeId] ?? emptyHome;
      if ((current.drafts[key] ?? '') === value) return state;
      const drafts = { ...current.drafts };
      if (value) drafts[key] = value;
      else delete drafts[key];
      return { homes: { ...state.homes, [homeId]: { ...current, drafts } } };
    }),
  clearDraft: (homeId, threadId) =>
    set((state) => {
      const key = threadId ?? '';
      const current = state.homes[homeId] ?? emptyHome;
      if (!(key in current.drafts)) return state;
      const drafts = { ...current.drafts };
      delete drafts[key];
      return { homes: { ...state.homes, [homeId]: { ...current, drafts } } };
    }),
  // Move the new-chat draft to the server-assigned ID when a new conversation starts.
  assignNewThread: (homeId, assignedId) =>
    set((state) => {
      const current = state.homes[homeId] ?? emptyHome;
      const drafts = { ...current.drafts };
      if (current.activeId === null && drafts['']) {
        drafts[assignedId] = drafts[''];
        delete drafts[''];
      }
      return { homes: { ...state.homes, [homeId]: { activeId: assignedId, drafts } } };
    }),
  reset: () => set({ homes: {} }),
}));
