import { tva } from '@gluestack-ui/utils/nativewind-utils';
import { createContext, use, useMemo, type ComponentRef, type ReactNode, type Ref } from 'react';
import { View } from 'react-native';

import { CheckIcon, Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';

type ChoiceContextValue = {
  state: { value: string | null | undefined };
  actions: { select: (value: string) => void };
};

const ChoiceContext = createContext<ChoiceContextValue | null>(null);

const choiceGroupStyle = tva({
  base: 'flex-row gap-2',
});

const choiceItemStyle = tva({
  base: 'relative min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl px-2 pt-4 pb-3',
  variants: {
    selected: {
      true: 'bg-primary/15',
      false: 'bg-muted data-[active=true]:bg-accent',
    },
  },
});

export type ChoiceGroupProps<T extends string = string> = {
  value?: T | null;
  onChange?: (value: T) => void;
  children: ReactNode;
  accessibilityLabel?: string;
  className?: string;
  ref?: Ref<ComponentRef<typeof View>>;
};

export function ChoiceGroup<T extends string = string>({
  value,
  onChange,
  children,
  accessibilityLabel,
  className,
  ref,
}: ChoiceGroupProps<T>) {
  const ctx = useMemo<ChoiceContextValue | null>(
    () =>
      onChange ? { state: { value }, actions: { select: (next) => onChange(next as T) } } : null,
    [value, onChange],
  );
  const group = (
    <View
      ref={ref}
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      className={choiceGroupStyle({ class: className })}
    >
      {children}
    </View>
  );
  return ctx ? <ChoiceContext value={ctx}>{group}</ChoiceContext> : group;
}

export type ChoiceItemProps = {
  value?: string;
  icon?: ReactNode;
  label: string;
  selected?: boolean;
  onPress?: () => void;
  ref?: Ref<ComponentRef<typeof Pressable>>;
};

export function ChoiceItem({ value, icon, label, selected, onPress, ref }: ChoiceItemProps) {
  const ctx = use(ChoiceContext);
  const isSelected = selected ?? (value !== undefined && ctx?.state.value === value);
  const handlePress =
    onPress ?? (() => (value !== undefined ? ctx?.actions.select(value) : undefined));

  return (
    <Pressable
      ref={ref}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: isSelected }}
      onPress={handlePress}
      className={choiceItemStyle({ selected: isSelected })}
    >
      {isSelected ? (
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
          isSelected
            ? 'text-primary-strong text-center font-semibold'
            : 'text-foreground text-center font-semibold'
        }
      >
        {label}
      </Text>
    </Pressable>
  );
}
