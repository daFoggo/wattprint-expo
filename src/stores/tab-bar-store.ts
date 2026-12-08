import { create } from 'zustand';

// Offsets in dp. At or above TOP the bar is always expanded; a move of more than STEP flips it.
const TOP = 24;
const STEP = 12;

export type ScrollState = { collapsed: boolean; lastY: number | null };

// The iOS 26 "minimise on scroll down" rule for the floating tab bar. Returns the same object when nothing changes,
// so small moves add up from the last recorded offset and Zustand skips the render.
export function nextScroll(state: ScrollState, y: number): ScrollState {
  if (y <= TOP) return { collapsed: false, lastY: y };
  if (state.lastY === null) return { collapsed: state.collapsed, lastY: y };
  const moved = y - state.lastY;
  if (moved > STEP) return { collapsed: true, lastY: y };
  if (moved < -STEP) return { collapsed: false, lastY: y };
  return state;
}

type TabBarState = ScrollState & {
  scrolled: (y: number) => void;
  expand: () => void;
};

export const useTabBarStore = create<TabBarState>((set, get) => ({
  collapsed: false,
  lastY: null,
  scrolled: (y) => {
    const { collapsed, lastY } = get();
    const next = nextScroll({ collapsed, lastY }, y);
    if (next.collapsed !== collapsed || next.lastY !== lastY) set(next);
  },
  expand: () => set({ collapsed: false, lastY: null }),
}));
