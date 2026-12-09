import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Image } from 'expo-image';
import { SymbolView, type AndroidSymbol } from 'expo-symbols';
import { useEffect } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition, ReduceMotion } from 'react-native-reanimated';
import { withUniwind } from 'uniwind';

import { Pressable } from '@/components/ui/pressable';
import { TAB_BAR_HEIGHT, tabBarBottom } from '@/hooks/use-tab-bar-inset';
import { useKeyboardVisible } from '@/hooks/use-keyboard-visible';
import { useTabBarStore } from '@/stores/tab-bar-store';

const AnimatedView = withUniwind(Animated.createAnimatedComponent(View));
const StyledSymbol = withUniwind(SymbolView);
const StyledImage = withUniwind(Image);

const symbols: Readonly<Record<string, AndroidSymbol>> = {
  index: 'bolt',
  money: 'receipt_long',
  stats: 'bar_chart',
  devices: 'power',
};
const wappi = require('../../assets/images/wappi-idle.png');

// Sizes from the v2 mock (docs/design-system/DESIGN.md): a 296 dp capsule, collapsed to 52 dp.
const BAR_WIDTH = 296;
const SIDE = 16;
const COLLAPSED_LEFT = 20;
const FADE_ABOVE = 24;
const move = LinearTransition.duration(220).reduceMotion(ReduceMotion.System);
const fadeIn = FadeIn.duration(220).reduceMotion(ReduceMotion.System);
const fadeOut = FadeOut.duration(120).reduceMotion(ReduceMotion.System);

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

// The Android tab bar: a flat floating capsule (no glass, border or shadow) like the iOS 26 bar. It collapses to the
// selected tab while the content scrolls down (`useTabBarStore`), and a tap on the small capsule expands it again.
export function FloatingTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: BottomTabBarProps) {
  const collapsed = useTabBarStore((s) => s.collapsed);
  const expand = useTabBarStore((s) => s.expand);
  const keyboard = useKeyboardVisible();
  const { width } = useWindowDimensions();

  // Each tab keeps its own scroll offset, so a tab change starts expanded and forgets the old offset.
  useEffect(() => expand(), [state.index, expand]);

  if (keyboard) return null;

  const bottom = tabBarBottom(insets.bottom);
  const shown = collapsed ? [state.routes[state.index]] : state.routes;

  return (
    <View
      pointerEvents="box-none"
      className="absolute inset-x-0 bottom-0"
      style={{ paddingBottom: bottom }}
    >
      {/* Solid behind the capsule so a card scrolling under it (same `bg-card`) never blurs its edge. */}
      <View
        pointerEvents="none"
        className="from-background absolute inset-x-0 bottom-0 bg-linear-to-t from-70% to-transparent"
        style={{ height: bottom + TAB_BAR_HEIGHT + FADE_ABOVE }}
      />
      <AnimatedView
        testID="tab-bar"
        accessibilityRole="tablist"
        layout={move}
        className={`bg-card flex-row rounded-full ${collapsed ? 'self-start' : 'self-center px-1'}`}
        style={
          collapsed
            ? { height: TAB_BAR_HEIGHT, width: TAB_BAR_HEIGHT, marginLeft: COLLAPSED_LEFT }
            : { height: TAB_BAR_HEIGHT, width: BAR_WIDTH, maxWidth: width - 2 * SIDE }
        }
      >
        {shown.map((route) => {
          const focused = route.key === state.routes[state.index].key;
          const label = descriptors[route.key].options.title ?? route.name;
          const onPress = () => {
            if (collapsed) return expand();
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) navigateToTab(route.key);
          };
          return (
            <AnimatedView key={route.key} entering={fadeIn} exiting={fadeOut} className="flex-1">
              <Pressable
                accessibilityRole="tab"
                accessibilityLabel={label}
                accessibilityState={{ selected: focused }}
                onPress={onPress}
                onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
                className={`flex-1 justify-center ${collapsed ? 'items-center' : ''}`}
              >
                {/* Never flattened: on Android a flattened view that gains `bg-muted` (Back to a tab) lost its radius. */}
                <View
                  collapsable={false}
                  className={`h-10 items-center justify-center rounded-full ${collapsed ? 'w-10' : ''} ${focused ? 'bg-muted' : ''}`}
                >
                  <TabIcon name={route.name} />
                </View>
              </Pressable>
            </AnimatedView>
          );
        })}
      </AnimatedView>
    </View>
  );
}
