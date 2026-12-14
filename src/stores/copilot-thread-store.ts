type HomeState = {
  activeId: string | null;
  drafts: Record<string, string>;
};

const emptyHome: HomeState = { activeId: null, drafts: {} };

export function createCopilotThreadStore() {
  const listeners = new Set<() => void>();
  let state: Record<string, HomeState> = {};

  function emit() {
    for (const listener of listeners) listener();
  }

  function home(homeId: string): HomeState {
    return state[homeId] ?? emptyHome;
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getActive(homeId: string) {
      return home(homeId).activeId;
    },
    getDraft(homeId: string, threadId: string | null) {
      return home(homeId).drafts[threadId ?? ''] ?? '';
    },
    setActive(homeId: string, activeId: string | null) {
      const current = home(homeId);
      if (current.activeId === activeId) return;
      state = { ...state, [homeId]: { ...current, activeId } };
      emit();
    },
    setDraft(homeId: string, threadId: string | null, value: string) {
      const key = threadId ?? '';
      const current = home(homeId);
      if ((current.drafts[key] ?? '') === value) return;
      const drafts = { ...current.drafts };
      if (value) drafts[key] = value;
      else delete drafts[key];
      state = { ...state, [homeId]: { ...current, drafts } };
      emit();
    },
    clearDraft(homeId: string, threadId: string | null) {
      const key = threadId ?? '';
      const current = home(homeId);
      if (!(key in current.drafts)) return;
      const drafts = { ...current.drafts };
      delete drafts[key];
      state = { ...state, [homeId]: { ...current, drafts } };
      emit();
    },
    // Move the new-chat draft to the server-assigned ID when a new conversation starts.
    assignNewThread(homeId: string, assignedId: string) {
      const current = home(homeId);
      const drafts = { ...current.drafts };
      if (current.activeId === null && drafts['']) {
        drafts[assignedId] = drafts[''];
        delete drafts[''];
      }
      state = { ...state, [homeId]: { activeId: assignedId, drafts } };
      emit();
    },
    reset() {
      state = {};
      emit();
    },
  };
}

export const copilotThreads = createCopilotThreadStore();
