import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { showSnackbar, useSnackbarStore } from '@/stores/snackbar-store';
import { SnackbarHost } from '@/screens/layout/snackbar-host';

const mockUseTabBarInset = jest.fn(() => 84);

jest.mock('@/hooks/use-tab-bar-inset', () => ({
  useTabBarInset: () => mockUseTabBarInset(),
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 24, left: 0, right: 0 }),
}));

beforeEach(() => {
  jest.useFakeTimers();
  useSnackbarStore.getState().hide();
  mockUseTabBarInset.mockReturnValue(84);
});

afterEach(() => {
  useSnackbarStore.getState().hide();
  jest.useRealTimers();
});

test('renders nothing when no snackbar message is active', async () => {
  await render(<SnackbarHost />);
  expect(screen.queryByTestId('snackbar-host')).toBeNull();
});

test('renders snackbar with foreground bg, background text, radius 12, and polite live region', async () => {
  await render(<SnackbarHost />);

  await act(async () => {
    showSnackbar('Code copied');
  });

  const snackbar = screen.getByTestId('snackbar');
  expect(snackbar.props.className).toContain('bg-foreground');
  expect(snackbar.props.className).toContain('rounded-xl');
  expect(snackbar.props.accessibilityLiveRegion).toBe('polite');
  expect(screen.getByText('Code copied').props.className).toContain('text-background');
});

test('positions above tab bar when aboveTabBar is true, else uses bottom safe-area inset', async () => {
  await render(<SnackbarHost aboveTabBar />);
  await act(async () => {
    showSnackbar('Above tabs');
  });
  expect(screen.getByTestId('snackbar-host').props.style).toEqual({ bottom: 84 });

  await render(<SnackbarHost />);
  expect(screen.getByTestId('snackbar-host').props.style).toEqual({ bottom: 24 });
});

test('an action button runs its handler and hides the snackbar', async () => {
  const onPress = jest.fn();
  await render(<SnackbarHost />);
  await act(async () => {
    showSnackbar('Done', { label: 'Undo', onPress });
  });
  await fireEvent.press(screen.getByText('Undo'));
  expect(onPress).toHaveBeenCalledTimes(1);
  expect(useSnackbarStore.getState().message).toBeNull();
});
