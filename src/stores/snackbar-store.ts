import { create } from 'zustand';

const AUTO_HIDE_MS = 4000;

export type SnackbarAction = { label: string; onPress: () => void };

type SnackbarState = {
  message: string | null;
  /** One tap that reverses what the message reports; the snackbar hides when it is used. */
  action: SnackbarAction | null;
  show: (text: string, action?: SnackbarAction) => void;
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
  action: null,
  show: (text, action) => {
    clearHideTimer();
    set({ message: text, action: action ?? null });
    hideTimer = setTimeout(() => {
      hideTimer = null;
      set({ message: null, action: null });
    }, AUTO_HIDE_MS);
  },
  hide: () => {
    clearHideTimer();
    set({ message: null, action: null });
  },
}));

export function showSnackbar(text: string, action?: SnackbarAction): void {
  useSnackbarStore.getState().show(text, action);
}
