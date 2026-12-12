import { tva } from '@gluestack-ui/utils/nativewind-utils';
import type { ReactNode } from 'react';
import { View, type ViewProps } from 'react-native';

import {
  AlertCircleIcon,
  CheckCircleIcon,
  CloseCircleIcon,
  Icon,
  InfoIcon,
} from '@/components/ui/icon';
import { Text } from '@/components/ui/text';

const bannerIcons = {
  info: InfoIcon,
  success: CheckCircleIcon,
  warning: AlertCircleIcon,
  error: CloseCircleIcon,
} as const;

export type BannerTone = 'info' | 'success' | 'warning' | 'error';
export type BannerIconName = keyof typeof bannerIcons;

const bannerStyle = tva({
  base: 'w-full flex-row items-center gap-3 rounded-2xl py-3 pl-4 pr-3',
  variants: {
    tone: {
      info: 'bg-muted',
      success: 'bg-primary/15',
      warning: 'bg-warning/15',
      error: 'bg-destructive',
    },
  },
});

const bannerTextStyle = tva({
  base: 'flex-1',
  variants: {
    tone: {
      info: 'text-foreground',
      success: 'text-primary-strong',
      warning: 'text-warning-strong',
      error: 'text-destructive-foreground',
    },
  },
});

const bannerIconStyle = tva({
  base: 'shrink-0',
  variants: {
    tone: {
      info: 'text-foreground',
      success: 'text-primary-strong',
      warning: 'text-warning-strong',
      error: 'text-destructive-foreground',
    },
  },
});

export type BannerProps = Omit<ViewProps, 'children' | 'className'> & {
  tone: BannerTone;
  icon?: BannerIconName;
  children: ReactNode;
  className?: string;
};

export function Banner({ tone, icon, children, className, ...props }: BannerProps) {
  const IconComponent = bannerIcons[icon ?? tone];
  const isError = tone === 'error';

  return (
    <View
      accessible={isError}
      role={isError ? 'alert' : undefined}
      accessibilityLiveRegion={isError ? undefined : 'polite'}
      {...props}
      className={bannerStyle({ tone, class: className })}
    >
      <Icon as={IconComponent} size="lg" className={bannerIconStyle({ tone })} />
      {typeof children === 'string' || typeof children === 'number' ? (
        <Text size="sm" selectable={isError} className={bannerTextStyle({ tone })}>
          {children}
        </Text>
      ) : (
        <View className="flex-1">{children}</View>
      )}
    </View>
  );
}
