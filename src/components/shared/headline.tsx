import { tva } from '@gluestack-ui/utils/nativewind-utils';
import type { ReactNode } from 'react';
import { Text as InlineText } from 'react-native';

import { Text } from '@/components/ui/text';

type Props = { children?: ReactNode };

const headlineEmStyle = tva({
  base: 'text-primary-strong tabular-nums',
  variants: {
    size: {
      default: '',
      lg: 'text-4xl font-bold',
    },
  },
  defaultVariants: {
    size: 'default',
  },
});

export function Headline({ children }: Props) {
  return (
    <Text size="2xl" bold accessibilityRole="header">
      {children}
    </Text>
  );
}

export function HeadlineEm({ children, size = 'default' }: Props & { size?: 'default' | 'lg' }) {
  return <InlineText className={headlineEmStyle({ size })}>{children}</InlineText>;
}
