import { fireEvent, render, screen } from '@testing-library/react-native';
import type { BottomTabBarProps } from 'expo-router/js-tabs';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { useKeyboardVisible } from '@/hooks/use-keyboard-visible';
import { FloatingTabBar } from '@/components/layout/floating-tab-bar';

jest.mock('@/hooks/use-keyboard-visible', () => ({ useKeyboardVisible: jest.fn(() => false) }));

const titles = {
  index: 'Đang dùng',
  money: 'Tiền điện',
  wappi: 'Wappi',
  stats: 'Thống kê',
  devices: 'Thiết bị',
};
const routes = Object.keys(titles).map((name) => ({ key: `${name}-key`, name }));
const descriptors = Object.fromEntries(
  Object.entries(titles).map(([name, title]) => [`${name}-key`, { options: { title } }]),
) as unknown as BottomTabBarProps['descriptors'];

const setup = (index = 1) => {
  const emit = jest.fn(() => ({ defaultPrevented: false }));
  const navigateToTab = jest.fn();
  const props = {
    state: { index, routes },
    descriptors,
    emitter: { emit } as unknown as BottomTabBarProps['emitter'],
    navigateToTab,
    insets: { top: 0, right: 0, bottom: 0, left: 0 },
  };
  const ui = (p: BottomTabBarProps) => (
    <GluestackUIProvider>
      <FloatingTabBar {...p} />
    </GluestackUIProvider>
  );
  return { emit, navigateToTab, props, ui };
};

test('shows the five tabs by name with the focused one selected', async () => {
  const { props, ui } = setup();
  await render(ui(props));
  expect(screen.getByTestId('tab-bar').props.accessibilityRole).toBe('tablist');
  const tabs = screen.getAllByRole('tab');
  expect(tabs.map((tab) => tab.props.accessibilityLabel)).toEqual(Object.values(titles));
  expect(screen.getByRole('tab', { name: 'Tiền điện', selected: true })).toBeTruthy();
  expect(screen.getByRole('tab', { name: 'Thống kê', selected: false })).toBeTruthy();
});

test('pressing another tab emits tabPress and navigates; the focused tab does not navigate', async () => {
  const { emit, navigateToTab, props, ui } = setup();
  await render(ui(props));
  await fireEvent.press(screen.getByRole('tab', { name: 'Thống kê' }));
  expect(emit).toHaveBeenCalledWith({
    type: 'tabPress',
    target: 'stats-key',
    canPreventDefault: true,
  });
  expect(navigateToTab).toHaveBeenCalledWith('stats-key');

  navigateToTab.mockClear();
  await fireEvent.press(screen.getByRole('tab', { name: 'Tiền điện' }));
  expect(navigateToTab).not.toHaveBeenCalled();
});

test('a prevented tabPress does not navigate; long press emits tabLongPress', async () => {
  const { emit, navigateToTab, props, ui } = setup();
  emit.mockReturnValueOnce({ defaultPrevented: true });
  await render(ui(props));
  await fireEvent.press(screen.getByRole('tab', { name: 'Thiết bị' }));
  expect(navigateToTab).not.toHaveBeenCalled();
  await fireEvent(screen.getByRole('tab', { name: 'Thiết bị' }), 'longPress');
  expect(emit).toHaveBeenLastCalledWith({ type: 'tabLongPress', target: 'devices-key' });
});

test('hidden while the keyboard is up', async () => {
  jest.mocked(useKeyboardVisible).mockReturnValue(true);
  const { props, ui } = setup();
  await render(ui(props));
  expect(screen.queryByTestId('tab-bar')).toBeNull();
  jest.mocked(useKeyboardVisible).mockReturnValue(false);
});

test('never wider than the screen minus 32 dp', async () => {
  const { props, ui } = setup();
  await render(ui(props));
  expect(screen.getByTestId('tab-bar')).toHaveStyle({ maxWidth: 750 - 32 });
});

// Jest cannot resolve classes: a capsule with no vertical padding lets each tab fill its 52 dp height (48 dp minimum).
test('tabs fill the 52 dp capsule height', async () => {
  const { props, ui } = setup();
  await render(ui(props));
  const bar = screen.getByTestId('tab-bar');
  expect(bar).toHaveStyle({ height: 52 });
  expect((bar.props.className as string).split(' ').filter((t) => /^p[ytb]?-/.test(t))).toEqual([]);
});
