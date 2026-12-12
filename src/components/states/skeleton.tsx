import { tva } from '@gluestack-ui/utils/nativewind-utils';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { View, type ViewProps } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

// A tint of the text colour, so a bone shows on the screen and inside a card, in both themes.
const boneStyle = tva({ base: 'rounded-full bg-foreground/10' });
// Uniwind does not let a later `size-*` or smaller `h-*` beat an earlier height, so the default is left out.
const setsHeight = /(^|\s)(h|size)-/;

/** One grey block. Give it the size of the text, icon or chart it stands for. */
export function Bone({ className }: { className?: string }) {
  const height = className && setsHeight.test(className) ? '' : 'h-4 ';
  return <View className={boneStyle({ class: height + (className ?? '') })} />;
}

type SkeletonProps = ViewProps & { label?: string; className?: string };

/**
 * The pulsing wrapper of one section's skeleton. It draws nothing itself: the caller lays out `Bone`s with the
 * same containers and spacing as the content still to come, so nothing moves when the data arrives.
 */
export function Skeleton({ label, style, children, ...props }: SkeletonProps) {
  const { t } = useTranslation();
  const opacity = useSharedValue(1);
  useEffect(() => {
    opacity.set(withRepeat(withTiming(0.4, { duration: 800 }), -1, true));
  }, [opacity]);
  const pulse = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return (
    <Animated.View
      {...props}
      style={[pulse, style]}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label ?? t('states.loading')}
    >
      {children}
    </Animated.View>
  );
}
