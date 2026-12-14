import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View, type ViewProps } from 'react-native';

import { Text } from '@/components/ui/text';

import { stateContainerStyle } from './state-style';

type EmptyStateProps = Omit<ViewProps, 'children' | 'className'> & {
  title?: string;
  description?: string;
  className?: string;
  /** A drawing above the title, decoration only. */
  art?: ReactNode;
  // Action slot, e.g. a `Button`. The state does not know what the action is.
  children?: ReactNode;
};

export function EmptyState({
  title,
  description,
  className,
  art,
  children,
  ...props
}: EmptyStateProps) {
  const { t } = useTranslation();
  return (
    <View {...props} className={stateContainerStyle({ class: className })}>
      {art}
      <Text size="lg" accessibilityRole="header" className="text-center font-semibold">
        {title ?? t('states.emptyTitle')}
      </Text>
      {description !== undefined && (
        <Text size="sm" className="text-muted-foreground text-center">
          {description}
        </Text>
      )}
      {children}
    </View>
  );
}
