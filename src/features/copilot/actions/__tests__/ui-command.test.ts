import { applyUiCommand, autoNavigate } from '@/features/copilot/actions/ui-command';
import { usePreferencesStore } from '@/stores/preferences-store';
import { useSnackbarStore } from '@/stores/snackbar-store';

const id = '0198a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b';
const t = (key: string, o?: Record<string, string>) => `${key}${o ? JSON.stringify(o) : ''}`;

beforeEach(() => {
  usePreferencesStore.setState({ theme: 'system', language: 'vi' });
  useSnackbarStore.getState().hide();
});

test('set_theme changes the theme and offers undo', () => {
  const undo = applyUiCommand({ id, kind: 'set_theme', value: 'dark', auto: false }, t);
  expect(usePreferencesStore.getState().theme).toBe('dark');
  expect(useSnackbarStore.getState().message).toContain('wappi.action.uiDone');
  undo?.();
  expect(usePreferencesStore.getState().theme).toBe('system');
});

test('set_language changes the language and can undo', () => {
  const undo = applyUiCommand({ id, kind: 'set_language', value: 'en', auto: false }, t);
  expect(usePreferencesStore.getState().language).toBe('en');
  undo?.();
  expect(usePreferencesStore.getState().language).toBe('vi');
});

test('ignores a value the app does not offer and navigate commands', () => {
  expect(applyUiCommand({ id, kind: 'set_theme', value: 'neon', auto: false }, t)).toBeUndefined();
  expect(usePreferencesStore.getState().theme).toBe('system');
  expect(
    applyUiCommand({ id, kind: 'navigate', target: { key: 'bill', params: {} }, auto: true }, t),
  ).toBeUndefined();
});

test('auto navigates only for a single navigate command flagged auto', () => {
  const nav = { id, kind: 'navigate' as const, target: { key: 'bill', params: {} }, auto: true };
  expect(autoNavigate([nav])).toBe('/money');
  expect(autoNavigate([{ ...nav, auto: false }])).toBeUndefined();
  expect(autoNavigate([nav, { ...nav, id: 'b' }])).toBeUndefined();
  expect(
    autoNavigate([nav, { id, kind: 'set_theme', value: 'dark', auto: false }]),
  ).toBeUndefined();
  expect(autoNavigate([{ ...nav, target: { key: 'nope', params: {} } }])).toBeUndefined();
});

test('undoing a language change restores "follow the device" when none was stored', () => {
  usePreferencesStore.setState({ theme: 'system', language: undefined });
  const undo = applyUiCommand({ id, kind: 'set_language', value: 'en', auto: false }, t);
  expect(usePreferencesStore.getState().language).toBe('en');
  undo?.();
  expect(usePreferencesStore.getState().language).toBeUndefined();
});
