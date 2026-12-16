import type { PressableProps } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { View } from 'react-native';

import { Pressable } from '@/components/ui/pressable';
import { switchStyle, switchThumbStyle } from '@/components/ui/skin/switch';

type SwitchProps = Omit<PressableProps, 'children' | 'onPress'> & {
  value: boolean;
  onValueChange?: (value: boolean) => void;
};

/** Drawn from the design gallery (52x32 track, 24 thumb); the native control cannot take that shape. */
export function Switch({ value, onValueChange, disabled, ...props }: SwitchProps) {
  const reduceMotion = useReducedMotion();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled: Boolean(disabled) }}
      hitSlop={8}
      {...props}
      disabled={disabled}
      onPress={() => onValueChange?.(!value)}
      className={switchStyle({ on: value, disabled: Boolean(disabled) })}
    >
      <Animated.View
        style={{
          transform: [{ translateX: value ? 20 : 0 }],
          transitionProperty: 'transform',
          transitionDuration: reduceMotion ? 0 : 150,
        }}
      >
        <View testID="switch-thumb" className={switchThumbStyle} />
      </Animated.View>
    </Pressable>
  );
}
