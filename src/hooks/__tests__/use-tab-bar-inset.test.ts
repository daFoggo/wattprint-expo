import { renderHook } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { useKeyboardVisible } from '@/hooks/use-keyboard-visible';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';

jest.mock('@/hooks/use-keyboard-visible', () => ({ useKeyboardVisible: jest.fn(() => false) }));

const keyboard = jest.mocked(useKeyboardVisible);

test('on Android a tab screen keeps the floating bar clear: bottom 16 + bar 52 + gap 16', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const { result } = await renderHook(() => useTabBarInset());
  expect(result.current).toBe(84);
});

test('no clearance while the keyboard hides the bar', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  keyboard.mockReturnValueOnce(true);
  const { result } = await renderHook(() => useTabBarInset());
  expect(result.current).toBe(0);
});

test('no clearance on iOS, where the native tab bar insets the content', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const { result } = await renderHook(() => useTabBarInset());
  expect(result.current).toBe(0);
});
