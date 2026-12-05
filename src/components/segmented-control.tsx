import { View } from 'react-native';

import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';

type Props<T extends string> = {
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
};

export function SegmentedControl<T extends string>({ value, options, onChange }: Props<T>) {
  return (
    <View
      testID="segmented-control"
      accessibilityRole="tablist"
      className="bg-muted flex-row rounded-full"
    >
      {options.map((option) => {
        const selected = value === option.value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            className={`min-h-12 flex-1 items-center justify-center rounded-full px-2 ${
              selected ? 'bg-card' : 'data-[active=true]:bg-accent'
            }`}
            onPress={() => onChange(option.value)}
          >
            <Text
              size="sm"
              bold={selected}
              className={`text-center ${selected ? 'text-foreground' : 'text-muted-foreground'}`}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
