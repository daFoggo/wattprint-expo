import { useEffect, useRef, useState } from 'react';
import { Animated, Easing } from 'react-native';

import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';

const BASE =
  'bg-destructive h-12 flex-1 flex-row items-center justify-center gap-2 overflow-hidden rounded-xl';

export type HoldButtonProps = {
  label: string;
  /** Shown while the finger is down. */
  holdingLabel: string;
  onConfirm: () => void;
  isDisabled?: boolean;
  /** The request after the hold is running. */
  busy?: boolean;
  holdMs?: number;
};

/**
 * Confirms only after a full press-and-hold: a tap, or a finger lifted early, does nothing. For
 * what cannot be taken back. A screen reader's activate action confirms at once, since a hold
 * cannot be made there.
 */
export function HoldButton({
  label,
  holdingLabel,
  onConfirm,
  isDisabled = false,
  busy = false,
  holdMs = 1200,
}: HoldButtonProps) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [fill] = useState(() => new Animated.Value(0));
  const off = isDisabled || busy;

  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    fill.stopAnimation();
    fill.setValue(0);
    setHolding(false);
  };
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const start = () => {
    if (off || timer.current) return;
    setHolding(true);
    Animated.timing(fill, {
      toValue: 1,
      duration: holdMs,
      easing: Easing.linear,
      useNativeDriver: false,
    }).start();
    timer.current = setTimeout(() => {
      timer.current = null;
      onConfirm();
    }, holdMs);
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: off || undefined, busy: busy || undefined }}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={() => {
        if (!off) onConfirm();
      }}
      disabled={off}
      onPressIn={start}
      onPressOut={stop}
      className={busy ? `${BASE} opacity-60` : BASE}
    >
      <Animated.View
        pointerEvents="none"
        className="bg-destructive-foreground/25 absolute inset-y-0 left-0"
        style={{ width: fill.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }}
      />
      <Text bold className="text-destructive-foreground">
        {holding ? holdingLabel : label}
      </Text>
    </Pressable>
  );
}
