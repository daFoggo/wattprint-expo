import { tva } from '@gluestack-ui/utils/nativewind-utils';
import { View, type ViewProps } from 'react-native';

import { Text } from '@/components/ui/text';

const avatarStyle = tva({
  base: 'shrink-0 items-center justify-center rounded-full',
  variants: {
    tone: {
      default: 'bg-muted',
      me: 'bg-primary/15',
    },
    // lg matches RoundIconButton, for a header where the avatar sits next to icon buttons.
    size: {
      default: 'size-10',
      lg: 'size-12',
    },
  },
  defaultVariants: {
    tone: 'default',
    size: 'default',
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
  size?: 'default' | 'lg';
  className?: string;
};

export function Avatar({
  initials,
  tone = 'default',
  size = 'default',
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
      className={avatarStyle({ tone, size, class: className })}
    >
      <Text size="sm" className={avatarTextStyle({ tone })}>
        {initials}
      </Text>
    </View>
  );
}
