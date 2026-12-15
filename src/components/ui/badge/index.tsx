'use client';
import { PrimitiveIcon } from '@gluestack-ui/core/icon/creator';
import type { VariantProps } from '@gluestack-ui/utils/nativewind-utils';
import { useStyleContext, withStyleContext } from '@gluestack-ui/utils/nativewind-utils';
import React from 'react';
import { Text, View } from 'react-native';
import { Svg } from 'react-native-svg';
import { badgeIconStyle, badgeStyle, badgeTextStyle } from '@/components/ui/skin/badge';
import { StyledUIIcon } from '@/components/ui/icon';

const SCOPE = 'BADGE';

const ContextView = withStyleContext(View, SCOPE);

type IBadgeProps = React.ComponentPropsWithoutRef<typeof ContextView> &
  VariantProps<typeof badgeStyle>;
function Badge({
  children,
  variant = 'default',
  className,
  ...props
}: { className?: string } & IBadgeProps) {
  return (
    <ContextView
      className={badgeStyle({ variant, class: className })}
      {...props}
      context={{ variant }}
    >
      {children}
    </ContextView>
  );
}

type IBadgeTextProps = React.ComponentPropsWithoutRef<typeof Text> &
  VariantProps<typeof badgeTextStyle>;

const BadgeText = React.forwardRef<React.ComponentRef<typeof Text>, IBadgeTextProps>(
  function BadgeText({ children, className, ...props }, ref) {
    const { variant: parentVariant } = useStyleContext(SCOPE);
    return (
      <Text
        ref={ref}
        className={badgeTextStyle({
          parentVariants: {
            variant: parentVariant,
          },
          class: className,
        })}
        {...props}
      >
        {children}
      </Text>
    );
  },
);

type IBadgeIconProps = React.ComponentPropsWithoutRef<typeof PrimitiveIcon> &
  VariantProps<typeof badgeIconStyle> & {
    size?: number;
  };

const BadgeIcon = React.forwardRef<React.ComponentRef<typeof Svg>, IBadgeIconProps>(
  function BadgeIcon({ className, size, ...props }, ref) {
    const { variant: parentVariant } = useStyleContext(SCOPE);

    if (typeof size === 'number') {
      return (
        <StyledUIIcon
          ref={ref}
          {...props}
          className={badgeIconStyle({ class: className })}
          size={size}
        />
      );
    } else if ((props?.height !== undefined || props?.width !== undefined) && size === undefined) {
      return <StyledUIIcon ref={ref} {...props} className={badgeIconStyle({ class: className })} />;
    }
    return (
      <StyledUIIcon
        className={badgeIconStyle({
          parentVariants: {
            variant: parentVariant,
          },
          class: className,
        })}
        {...props}
        ref={ref}
      />
    );
  },
);

Badge.displayName = 'Badge';
BadgeText.displayName = 'BadgeText';
BadgeIcon.displayName = 'BadgeIcon';

export { Badge, BadgeIcon, BadgeText };
