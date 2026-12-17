import { create } from 'zustand';

/**
 * What Wappi just did in the app (an alert saved or undone, a plan started or stopped), told to
 * the page behind the chat so it shows the result at once while the cache refresh lands. Two
 * screen areas read it, so it lives in the shared store layer.
 */
export type Settled = {
  id: string;
  kind: string;
  undone: boolean;
  /** The watch or plan the action touched; a page drops the entry once it lists it. */
  ref: string | null;
  title: string;
  detail: string | null;
};

const KEEP = 10;

type SettledState = {
  items: Settled[];
  settle: (entry: Settled) => void;
  /** A page that now lists what an entry told drops it, so it never returns when that changes later. */
  dismiss: (id: string) => void;
  clear: () => void;
};

export const useSettledStore = create<SettledState>()((set) => ({
  items: [],
  settle: (entry) =>
    set(({ items }) => ({
      items: [
        ...items.filter(
          (item) =>
            item.id !== entry.id &&
            // A stopped plan is no longer "starting".
            !(entry.kind === 'stop_plan' && item.kind === 'start_plan' && item.ref === entry.ref),
        ),
        entry,
      ].slice(-KEEP),
    })),
  dismiss: (id) =>
    set(({ items }) =>
      items.some((item) => item.id === id) ? { items: items.filter((i) => i.id !== id) } : {},
    ),
  clear: () => set({ items: [] }),
}));
