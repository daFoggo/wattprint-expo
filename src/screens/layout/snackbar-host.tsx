import { View } from 'react-native';
import Animated, { FadeIn, FadeOut, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Pressable } from '@/components/ui/pressable';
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
  const action = useSnackbarStore((s) => s.action);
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
        className="bg-foreground flex-row items-center gap-3 rounded-xl px-4 py-4"
      >
        <Text size="sm" className="text-background flex-1">
          {message}
        </Text>
        {action ? (
          <Pressable
            accessibilityRole="button"
            className="min-h-12 justify-center"
            onPress={() => {
              useSnackbarStore.getState().hide();
              action.onPress();
            }}
          >
            <Text size="sm" bold className="text-background">
              {action.label}
            </Text>
          </Pressable>
        ) : null}
      </AnimatedView>
    </View>
  );
}
