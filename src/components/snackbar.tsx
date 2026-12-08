import { View } from 'react-native';
import Animated, { FadeIn, FadeOut, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/text';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';
import { useSnackbarStore } from '@/stores/snackbar-store';

const AnimatedView = Animated.createAnimatedComponent(View);
const SAFE_BOTTOM_MIN = 16;
const enter = FadeIn.duration(200).reduceMotion(ReduceMotion.System);
const exit = FadeOut.duration(150).reduceMotion(ReduceMotion.System);

export type SnackbarHostProps = {
  aboveTabBar?: boolean;
};

export function SnackbarHost({ aboveTabBar = false }: SnackbarHostProps) {
  const message = useSnackbarStore((s) => s.message);
  const { bottom } = useSafeAreaInsets();
  const tabBarInset = useTabBarInset();

  if (message === null) return null;

  const bottomOffset =
    aboveTabBar && tabBarInset > 0 ? tabBarInset : Math.max(bottom, SAFE_BOTTOM_MIN);

  return (
    <View
      testID="snackbar-host"
      pointerEvents="box-none"
      className="absolute inset-x-4"
      style={{ bottom: bottomOffset }}
    >
      <AnimatedView
        testID="snackbar"
        entering={enter}
        exiting={exit}
        accessibilityLiveRegion="polite"
        className="bg-foreground rounded-xl px-4 py-3.5"
      >
        <Text size="sm" className="text-background">
          {message}
        </Text>
      </AnimatedView>
    </View>
  );
}
