import { showSnackbar, useSnackbarStore } from '@/stores/snackbar-store';

beforeEach(() => {
  jest.useFakeTimers();
  useSnackbarStore.getState().hide();
});

afterEach(() => {
  useSnackbarStore.getState().hide();
  jest.useRealTimers();
});

test('showSnackbar displays message and auto-hides after 4000 ms', () => {
  showSnackbar('Saved');
  expect(useSnackbarStore.getState().message).toBe('Saved');

  jest.advanceTimersByTime(3999);
  expect(useSnackbarStore.getState().message).toBe('Saved');

  jest.advanceTimersByTime(1);
  expect(useSnackbarStore.getState().message).toBeNull();
});

test('a second show() resets the 4000 ms timer', () => {
  showSnackbar('First');
  jest.advanceTimersByTime(3000);
  showSnackbar('Second');

  jest.advanceTimersByTime(3000);
  expect(useSnackbarStore.getState().message).toBe('Second');

  jest.advanceTimersByTime(1000);
  expect(useSnackbarStore.getState().message).toBeNull();
});

test('hide() clears the message and cancels any pending auto-hide timer', () => {
  showSnackbar('Hello');
  useSnackbarStore.getState().hide();
  expect(useSnackbarStore.getState().message).toBeNull();

  jest.advanceTimersByTime(4000);
  expect(useSnackbarStore.getState().message).toBeNull();
});
