import { create } from 'zustand';

const AUTO_HIDE_MS = 4000;

type SnackbarState = {
  message: string | null;
  show: (text: string) => void;
  hide: () => void;
};

let hideTimer: ReturnType<typeof setTimeout> | null = null;

function clearHideTimer() {
  if (hideTimer !== null) {
    clearTimeout(hideTimer);
    hideTimer = null;
  }
}

export const useSnackbarStore = create<SnackbarState>()((set) => ({
  message: null,
  show: (text) => {
    clearHideTimer();
    set({ message: text });
    hideTimer = setTimeout(() => {
      hideTimer = null;
      set({ message: null });
    }, AUTO_HIDE_MS);
  },
  hide: () => {
    clearHideTimer();
    set({ message: null });
  },
}));

export function showSnackbar(text: string): void {
  useSnackbarStore.getState().show(text);
}
