import { tva } from '@gluestack-ui/utils/nativewind-utils';
import { View, type ViewProps } from 'react-native';

import { Text } from '@/components/ui/text';

const avatarStyle = tva({
  base: 'size-10 shrink-0 items-center justify-center rounded-full',
  variants: {
    tone: {
      default: 'bg-muted',
      me: 'bg-primary/15',
    },
  },
  defaultVariants: {
    tone: 'default',
  },
});

const avatarTextStyle = tva({
  base: 'font-semibold',
  variants: {
    tone: {
      default: 'text-foreground',
      me: 'text-primary-strong',
    },
  },
  defaultVariants: {
    tone: 'default',
  },
});

export type AvatarProps = Omit<ViewProps, 'children' | 'className'> & {
  initials: string;
  tone?: 'default' | 'me';
  className?: string;
};

export function Avatar({
  initials,
  tone = 'default',
  accessibilityLabel,
  className,
  ...props
}: AvatarProps) {
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel ?? initials}
      {...props}
      className={avatarStyle({ tone, class: className })}
    >
      <Text size="sm" className={avatarTextStyle({ tone })}>
        {initials}
      </Text>
    </View>
  );
}
