import type { ReactNode } from 'react';
import { Text as InlineText } from 'react-native';

import { Text } from '@/components/ui/text';

type Props = { children?: ReactNode };

export function Headline({ children }: Props) {
  return (
    <Text size="2xl" bold accessibilityRole="header">
      {children}
    </Text>
  );
}

export function HeadlineEm({ children, large }: Props & { large?: boolean }) {
  return (
    <InlineText className={`text-primary-strong tabular-nums ${large ? 'text-4xl font-bold' : ''}`}>
      {children}
    </InlineText>
  );
}
