import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useKeyboardVisible } from './use-keyboard-visible';

export const TAB_BAR_HEIGHT = 52;
const GAP = 16;

// Distance from the screen bottom to the floating tab bar's bottom edge.
export const tabBarBottom = (insetBottom: number) => Math.max(insetBottom, GAP);

// Space a tab screen keeps free under its content so the floating bar (Android) never covers it. iOS returns 0: the
// native tab bar insets scroll views itself. While the keyboard is up the bar is hidden, so nothing is reserved.
export function useTabBarInset() {
  const { bottom } = useSafeAreaInsets();
  const keyboard = useKeyboardVisible();
  if (Platform.OS === 'ios' || keyboard) return 0;
  return tabBarBottom(bottom) + TAB_BAR_HEIGHT + GAP;
}
