import { Path } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { View, type ViewProps } from 'react-native';

import { Button, ButtonIcon, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { errorMessage } from '@/lib/errors';

import { stateContainerStyle } from './state-style';

import { createIcon } from '@/components/ui/icon';

// gluestack's createIcon overrides a Path without these two: filled, with stroke "".
const RetryIcon = createIcon({
  viewBox: '0 0 24 24',
  path: (
    <Path
      d="M3 4v6h6M3.6 10a8.5 8.5 0 1 1 0 5"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
});

type ErrorStateProps = Omit<ViewProps, 'children' | 'className'> & {
  error: unknown;
  title?: string;
  onRetry?: () => void;
  className?: string;
};

export function ErrorState({ error, title, onRetry, className, ...props }: ErrorStateProps) {
  const { t } = useTranslation();
  const message = errorMessage(error, t);
  return (
    <View {...props} className={stateContainerStyle({ class: className })}>
      <Text size="lg" accessibilityRole="header" className="text-center font-semibold">
        {title ?? t('errors.title')}
      </Text>
      <Text
        size="sm"
        selectable
        accessibilityLiveRegion="polite"
        className="text-muted-foreground text-center"
      >
        {message}
      </Text>
      {onRetry !== undefined && (
        <Button variant="outline" onPress={onRetry}>
          <ButtonIcon as={RetryIcon} />
          <ButtonText>{t('errors.retry')}</ButtonText>
        </Button>
      )}
    </View>
  );
}
