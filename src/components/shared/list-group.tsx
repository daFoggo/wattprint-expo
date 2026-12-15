import { tva } from '@gluestack-ui/utils/nativewind-utils';
import { Children, Fragment, isValidElement, type ElementType, type ReactNode } from 'react';
import { View, type ViewProps } from 'react-native';

import { Divider } from '@/components/ui/divider';
import { ChevronRightIcon, Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';

const listGroupStyle = tva({
  base: 'bg-card rounded-3xl overflow-hidden',
});

export const listRowBaseStyle = tva({
  // Full bleed: the pressed fill runs edge to edge and the card clips its corners.
  base: 'flex-row items-center gap-3 px-4 py-2',
  variants: {
    size: {
      default: 'min-h-14',
      tall: 'min-h-16',
    },
    interactive: {
      true: 'data-[active=true]:bg-accent',
      false: '',
    },
    disabled: {
      true: 'opacity-40',
      false: '',
    },
  },
  defaultVariants: {
    size: 'default',
    interactive: false,
    disabled: false,
  },
});

const listRowTitleStyle = tva({
  base: 'font-semibold',
  variants: {
    tone: {
      default: 'text-foreground',
      warning: 'text-foreground',
      danger: 'text-destructive',
    },
  },
  defaultVariants: {
    tone: 'default',
  },
});

const listRowIconStyle = tva({
  base: 'shrink-0',
  variants: {
    tone: {
      default: 'text-primary-strong',
      warning: 'text-warning-strong',
      danger: 'text-destructive',
    },
  },
  defaultVariants: {
    tone: 'default',
  },
});

export type ListGroupProps = Omit<ViewProps, 'className'> & {
  children?: ReactNode;
  className?: string;
};

export function ListGroup({ children, className, ...props }: ListGroupProps) {
  const items = Children.toArray(children);
  return (
    <View {...props} className={listGroupStyle({ class: className })}>
      {items.map((child, index) => (
        <Fragment key={isValidElement(child) && child.key != null ? child.key : index}>
          {index > 0 ? <Divider testID="list-group-divider" className="bg-border/60" /> : null}
          {child}
        </Fragment>
      ))}
    </View>
  );
}

/** The chevron of a pressable row, also drawn by row skeletons: it ships with the app. */
export function RowChevron() {
  return <Icon as={ChevronRightIcon} size="md" className="text-muted-foreground" />;
}

type RowContentProps = {
  icon?: ElementType;
  leading?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  value?: ReactNode;
  trailing?: 'chevron' | 'none' | ReactNode;
  tone?: 'default' | 'warning' | 'danger';
};

function RowContent({
  icon,
  leading,
  title,
  subtitle,
  value,
  trailing = 'none',
  tone = 'default',
}: RowContentProps) {
  return (
    <>
      {leading !== undefined ? (
        leading
      ) : icon !== undefined ? (
        <Icon as={icon} size="xl" className={listRowIconStyle({ tone })} />
      ) : null}
      <View className="min-w-0 flex-1 gap-1">
        {typeof title === 'string' ? (
          <Text size="md" className={listRowTitleStyle({ tone })}>
            {title}
          </Text>
        ) : (
          title
        )}
        {typeof subtitle === 'string' && subtitle ? (
          <Text size="sm" className="text-muted-foreground">
            {subtitle}
          </Text>
        ) : (
          subtitle
        )}
      </View>
      {typeof value === 'string' || typeof value === 'number' ? (
        <Text size="md" className="text-foreground text-right font-medium tabular-nums">
          {value}
        </Text>
      ) : value !== undefined && value !== null ? (
        value
      ) : null}
      {trailing === 'chevron' ? (
        <View testID="list-row-chevron" className="shrink-0">
          <RowChevron />
        </View>
      ) : trailing === 'none' ? null : (
        trailing
      )}
    </>
  );
}

export type ActionRowProps = RowContentProps & {
  onPress?: () => void;
  disabled?: boolean;
  size?: 'default' | 'tall';
  accessibilityLabel?: string;
  testID?: string;
  className?: string;
};

// Without a handler (and not disabled) there is nothing to press: the row draws as an InfoRow.
export function ActionRow({
  title,
  value,
  trailing,
  size = 'default',
  tone = 'default',
  onPress,
  disabled,
  accessibilityLabel,
  testID,
  className,
  icon,
  leading,
  subtitle,
}: ActionRowProps) {
  const computedLabel =
    accessibilityLabel ??
    (typeof title === 'string'
      ? typeof value === 'string' || typeof value === 'number'
        ? `${title}, ${value}`
        : title
      : undefined);

  if (!onPress && !disabled) {
    return (
      <InfoRow
        testID={testID}
        accessibilityLabel={computedLabel}
        size={size}
        tone={tone}
        className={className}
        icon={icon}
        leading={leading}
        title={title}
        subtitle={subtitle}
        value={value}
        trailing={trailing === 'chevron' ? 'none' : trailing}
      />
    );
  }

  return (
    <Pressable
      testID={testID}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={computedLabel}
      onPress={onPress}
      className={listRowBaseStyle({
        size,
        interactive: true,
        disabled: Boolean(disabled),
        class: className,
      })}
    >
      <RowContent
        icon={icon}
        leading={leading}
        title={title}
        subtitle={subtitle}
        value={value}
        trailing={trailing ?? 'chevron'}
        tone={tone}
      />
    </Pressable>
  );
}

export type InfoRowProps = RowContentProps & {
  disabled?: boolean;
  size?: 'default' | 'tall';
  accessibilityLabel?: string;
  testID?: string;
  className?: string;
};

export function InfoRow({
  title,
  value,
  trailing = 'none',
  size = 'default',
  tone = 'default',
  disabled,
  accessibilityLabel,
  testID,
  className,
  icon,
  leading,
  subtitle,
}: InfoRowProps) {
  return (
    <View
      testID={testID}
      accessible={accessibilityLabel ? true : undefined}
      accessibilityLabel={accessibilityLabel}
      className={listRowBaseStyle({
        size,
        interactive: false,
        disabled: Boolean(disabled),
        class: className,
      })}
    >
      <RowContent
        icon={icon}
        leading={leading}
        title={title}
        subtitle={subtitle}
        value={value}
        trailing={trailing}
        tone={tone}
      />
    </View>
  );
}
