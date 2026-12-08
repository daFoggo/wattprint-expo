import type { ComponentRef, ReactNode, Ref } from 'react';
import { View } from 'react-native';
import { tva } from '@gluestack-ui/utils/nativewind-utils';

import { CheckIcon, Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';

const choiceGroupStyle = tva({
  base: 'flex-row gap-2',
});

const choiceItemStyle = tva({
  base: 'relative min-h-12 flex-1 items-center justify-center gap-1.5 rounded-2xl px-2 pt-3.5 pb-3',
  variants: {
    selected: {
      true: 'bg-primary/15',
      false: 'bg-muted data-[active=true]:bg-accent',
    },
  },
});

export type ChoiceGroupProps = {
  children: ReactNode;
  accessibilityLabel?: string;
  className?: string;
  ref?: Ref<ComponentRef<typeof View>>;
};

export function ChoiceGroup({ children, accessibilityLabel, className, ref }: ChoiceGroupProps) {
  return (
    <View
      ref={ref}
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      className={choiceGroupStyle({ class: className })}
    >
      {children}
    </View>
  );
}

export type ChoiceItemProps = {
  icon?: ReactNode;
  label: string;
  selected: boolean;
  onPress: () => void;
  ref?: Ref<ComponentRef<typeof Pressable>>;
};

export function ChoiceItem({ icon, label, selected, onPress, ref }: ChoiceItemProps) {
  return (
    <Pressable
      ref={ref}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      className={choiceItemStyle({ selected })}
    >
      {selected ? (
        <View
          testID="choice-item-check"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="bg-primary-strong absolute top-2 right-2 h-5 w-5 items-center justify-center rounded-full"
        >
          <Icon as={CheckIcon} size="2xs" className="text-primary-foreground" />
        </View>
      ) : null}
      {icon ? (
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {icon}
        </View>
      ) : null}
      <Text
        size="sm"
        className={
          selected
            ? 'text-primary-strong text-center font-semibold'
            : 'text-foreground text-center font-semibold'
        }
      >
        {label}
      </Text>
    </Pressable>
  );
}
