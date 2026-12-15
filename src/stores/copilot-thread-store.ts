import { createStore } from 'zustand/vanilla';

type HomeState = {
  activeId: string | null;
  drafts: Record<string, string>;
};

const emptyHome: HomeState = { activeId: null, drafts: {} };

export function createCopilotThreadStore() {
  const store = createStore<Record<string, HomeState>>()(() => ({}));

  function home(homeId: string): HomeState {
    return store.getState()[homeId] ?? emptyHome;
  }

  return {
    subscribe: store.subscribe,
    getActive(homeId: string) {
      return home(homeId).activeId;
    },
    getDraft(homeId: string, threadId: string | null) {
      return home(homeId).drafts[threadId ?? ''] ?? '';
    },
    setActive(homeId: string, activeId: string | null) {
      const current = home(homeId);
      if (current.activeId === activeId) return;
      store.setState({ [homeId]: { ...current, activeId } });
    },
    setDraft(homeId: string, threadId: string | null, value: string) {
      const key = threadId ?? '';
      const current = home(homeId);
      if ((current.drafts[key] ?? '') === value) return;
      const drafts = { ...current.drafts };
      if (value) drafts[key] = value;
      else delete drafts[key];
      store.setState({ [homeId]: { ...current, drafts } });
    },
    clearDraft(homeId: string, threadId: string | null) {
      const key = threadId ?? '';
      const current = home(homeId);
      if (!(key in current.drafts)) return;
      const drafts = { ...current.drafts };
      delete drafts[key];
      store.setState({ [homeId]: { ...current, drafts } });
    },
    // Move the new-chat draft to the server-assigned ID when a new conversation starts.
    assignNewThread(homeId: string, assignedId: string) {
      const current = home(homeId);
      const drafts = { ...current.drafts };
      if (current.activeId === null && drafts['']) {
        drafts[assignedId] = drafts[''];
        delete drafts[''];
      }
      store.setState({ [homeId]: { activeId: assignedId, drafts } });
    },
    reset() {
      store.setState({}, true);
    },
  };
}

export const copilotThreads = createCopilotThreadStore();
