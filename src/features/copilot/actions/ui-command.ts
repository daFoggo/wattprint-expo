import type { Href } from 'expo-router';

import type { UiCommand } from '@/features/copilot/actions/schemas';
import { targetHref } from '@/features/copilot/actions/targets';
import { showSnackbar } from '@/stores/snackbar-store';
import { usePreferencesStore, type ThemePreference } from '@/stores/preferences-store';

type Translate = (key: string, options?: Record<string, string>) => string;

const themes: readonly string[] = ['light', 'dark', 'system'];
const languages: readonly string[] = ['vi', 'en'];

/**
 * Applies a device-only command and shows "Done · Undo". Returns the undo; navigate and values
 * the app does not offer return nothing.
 */
export function applyUiCommand(command: UiCommand, t: Translate): (() => void) | undefined {
  const store = usePreferencesStore.getState();
  let undo: (() => void) | undefined;
  if (command.kind === 'set_theme' && command.value && themes.includes(command.value)) {
    const before = store.theme;
    store.setTheme(command.value as ThemePreference);
    undo = () => usePreferencesStore.getState().setTheme(before);
  } else if (
    command.kind === 'set_language' &&
    command.value &&
    languages.includes(command.value)
  ) {
    const before = store.language;
    store.setLanguage(command.value as 'vi' | 'en');
    // `undefined` means follow the device; the setter takes a language only, so set the field.
    undo = () => usePreferencesStore.setState({ language: before });
  }
  if (undo)
    showSnackbar(t('wappi.action.uiDone'), { label: t('wappi.action.undo'), onPress: undo });
  return undo;
}

/** The page to open on its own: only when the answer holds exactly one command, a flagged navigate. */
export function autoNavigate(commands: readonly UiCommand[]): Href | undefined {
  const [only] = commands;
  return commands.length === 1 && only.kind === 'navigate' && only.auto
    ? targetHref(only.target)
    : undefined;
}
