import { tva } from '@gluestack-ui/utils/nativewind-utils';
import { useId, type ReactNode } from 'react';
import { View, type ViewProps } from 'react-native';

import { Text } from '@/components/ui/text';

const formFieldStyle = tva({
  base: 'w-full gap-2',
});

export type FormFieldProps = Omit<ViewProps, 'children' | 'className'> & {
  label?: string;
  error?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
};

export function FormField({ label, error, hint, children, className, ...props }: FormFieldProps) {
  const errorId = useId();

  return (
    <View
      accessibilityHint={error ? errorId : hint}
      {...props}
      className={formFieldStyle({ class: className })}
    >
      {label ? (
        <Text size="sm" className="text-foreground font-semibold">
          {label}
        </Text>
      ) : null}
      {children}
      {error ? (
        <Text
          nativeID={errorId}
          selectable
          accessibilityLiveRegion="polite"
          size="sm"
          className="text-destructive"
        >
          {error}
        </Text>
      ) : hint ? (
        <Text size="sm" className="text-muted-foreground">
          {hint}
        </Text>
      ) : null}
    </View>
  );
}
