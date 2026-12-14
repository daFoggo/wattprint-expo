import { tva } from '@gluestack-ui/utils/nativewind-utils';
import { Image } from 'expo-image';
import { View, type ViewProps } from 'react-native';
import { withUniwind } from 'uniwind';

import { Text } from '@/components/ui/text';

const StyledImage = withUniwind(Image);

const avatarStyle = tva({
  base: 'size-10 shrink-0 items-center justify-center overflow-hidden rounded-full',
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
  /** A photo over the initials, which stay when it cannot load. */
  uri?: string | null;
  tone?: 'default' | 'me';
  className?: string;
};

export function Avatar({
  initials,
  uri,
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
      {uri ? (
        <StyledImage
          testID="avatar-photo"
          source={uri}
          contentFit="cover"
          className="absolute inset-0"
        />
      ) : null}
    </View>
  );
}
