import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Image } from 'expo-image';
import { SymbolView, type AndroidSymbol } from 'expo-symbols';
import { useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { withUniwind } from 'uniwind';

import { Pressable } from '@/components/ui/pressable';
import { TAB_BAR_HEIGHT, tabBarBottom } from '@/hooks/use-tab-bar-inset';
import { useKeyboardVisible } from '@/hooks/use-keyboard-visible';

const StyledSymbol = withUniwind(SymbolView);
const StyledImage = withUniwind(Image);

const symbols: Readonly<Record<string, AndroidSymbol>> = {
  index: 'bolt',
  money: 'account_balance_wallet',
  stats: 'bar_chart',
  devices: 'microwave',
};
const wappi = require('../../../assets/images/wappi-idle.png');

// Sizes from the v2 mock (docs/design-system/DESIGN.md): a 296 dp capsule.
const BAR_WIDTH = 296;
const SIDE = 16;

function TabIcon({ name }: { name: string }) {
  if (name === 'wappi') {
    return (
      <StyledImage
        accessible={false}
        source={wappi}
        // The PNG's face fills about 55% of its box, so 40 dp draws a ~22 dp face, level with the 24 dp symbols.
        className="size-10"
        contentFit="contain"
      />
    );
  }
  return (
    <StyledSymbol
      name={{ android: symbols[name] ?? 'circle' }}
      size={24}
      tintColorClassName="accent-foreground"
    />
  );
}

// The Android tab bar: a floating capsule like the iOS 26 bar. Nothing is drawn behind it, so the screen scrolls
// visibly under and around it; its shadow keeps it apart from a card of the same colour.
export function FloatingTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: BottomTabBarProps) {
  const keyboard = useKeyboardVisible();
  const { width } = useWindowDimensions();
  const barWidth = Math.min(BAR_WIDTH, width - 2 * SIDE);
  // Equal tabs inside the px-1 padding; the pill slides to the selected one (still under reduced motion).
  const tabWidth = (barWidth - 8) / state.routes.length;
  const offset = state.index * tabWidth;
  const slide = useAnimatedStyle(() => ({
    transform: [{ translateX: withTiming(offset, { duration: 150 }) }],
  }));

  if (keyboard) return null;

  return (
    <View
      pointerEvents="box-none"
      className="absolute inset-x-0 bottom-0 items-center"
      style={{ paddingBottom: tabBarBottom(insets.bottom) }}
    >
      <View
        testID="tab-bar"
        accessibilityRole="tablist"
        className="bg-card flex-row rounded-full px-1 shadow-lg"
        style={{ height: TAB_BAR_HEIGHT, width: BAR_WIDTH, maxWidth: width - 2 * SIDE }}
      >
        <Animated.View
          pointerEvents="none"
          className="absolute inset-y-0 left-1 justify-center"
          style={[{ width: tabWidth }, slide]}
        >
          <View className="h-10 rounded-full bg-muted" />
        </Animated.View>
        {state.routes.map((route) => {
          const focused = route.key === state.routes[state.index].key;
          const label = descriptors[route.key].options.title ?? route.name;
          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) navigateToTab(route.key);
          };
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected: focused }}
              onPress={onPress}
              onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
              className="flex-1 justify-center"
            >
              <View className="h-10 items-center justify-center">
                <TabIcon name={route.name} />
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
