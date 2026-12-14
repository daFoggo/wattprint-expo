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

const listRowStyle = tva({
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
  variants: {
    tone: {
      default: 'text-foreground',
      warning: 'text-foreground',
      danger: 'text-destructive',
    },
    weight: {
      regular: 'font-normal',
      semibold: 'font-semibold',
      bold: 'font-bold',
    },
  },
  defaultVariants: {
    tone: 'default',
    weight: 'semibold',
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

const listRowSubtitleStyle = tva({
  variants: {
    tone: {
      default: 'text-muted-foreground',
      primary: 'text-primary-strong font-medium',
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

export type ListRowProps = {
  icon?: ElementType;
  title: string;
  titleWeight?: 'regular' | 'semibold' | 'bold';
  /** A string, or a node such as the bone of a figure still to come. */
  subtitle?: ReactNode;
  subtitleLines?: number;
  subtitleTone?: 'default' | 'primary';
  value?: ReactNode;
  trailing?: 'chevron' | 'none' | ReactNode;
  size?: 'default' | 'tall';
  tone?: 'default' | 'warning' | 'danger';
  onPress?: () => void;
  leading?: ReactNode;
  disabled?: boolean;
  accessibilityLabel?: string;
  testID?: string;
  className?: string;
};

/** The chevron of a pressable row, also drawn by row skeletons: it ships with the app. */
export function RowChevron() {
  return <Icon as={ChevronRightIcon} size="md" className="text-muted-foreground" />;
}

export function ListRow({
  icon,
  title,
  titleWeight = 'semibold',
  subtitle,
  subtitleLines,
  subtitleTone = 'default',
  value,
  trailing,
  size = 'default',
  tone = 'default',
  onPress,
  leading,
  disabled,
  accessibilityLabel,
  testID,
  className,
}: ListRowProps) {
  const resolvedTrailing = trailing ?? (onPress ? 'chevron' : 'none');
  const computedLabel =
    accessibilityLabel ??
    (typeof value === 'string' || typeof value === 'number' ? `${title}, ${value}` : title);

  const content = (
    <>
      {leading !== undefined ? (
        leading
      ) : icon !== undefined ? (
        <Icon as={icon} size="xl" className={listRowIconStyle({ tone })} />
      ) : null}
      <View className="min-w-0 flex-1 gap-1">
        <Text size="md" className={listRowTitleStyle({ tone, weight: titleWeight })}>
          {title}
        </Text>
        {typeof subtitle === 'string' && subtitle ? (
          <Text
            size="sm"
            numberOfLines={subtitleLines}
            className={listRowSubtitleStyle({ tone: subtitleTone })}
          >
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
      {resolvedTrailing === 'chevron' ? (
        <View testID="list-row-chevron" className="shrink-0">
          <RowChevron />
        </View>
      ) : resolvedTrailing === 'none' ? null : (
        resolvedTrailing
      )}
    </>
  );

  if (onPress) {
    return (
      <Pressable
        testID={testID}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={computedLabel}
        onPress={onPress}
        className={listRowStyle({
          size,
          interactive: true,
          disabled: Boolean(disabled),
          class: className,
        })}
      >
        {content}
      </Pressable>
    );
  }

  return (
    <View
      testID={testID}
      accessibilityLabel={accessibilityLabel}
      className={listRowStyle({
        size,
        interactive: false,
        disabled: Boolean(disabled),
        class: className,
      })}
    >
      {content}
    </View>
  );
}
