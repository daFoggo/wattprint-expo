import { useTranslation } from 'react-i18next';
import { Text, View, type ViewProps } from 'react-native';

import { actionIcons } from '@/components/shared/action-icons';
import { Button, ButtonIcon, ButtonText } from '@/components/ui/button';
import { errorMessage } from '@/lib/errors';

import { stateContainerStyle } from './state-style';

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
      <Text
        accessibilityRole="header"
        className="font-sans text-foreground text-center text-lg font-semibold"
      >
        {title ?? t('errors.title')}
      </Text>
      <Text
        selectable
        accessibilityLiveRegion="polite"
        className="font-sans text-muted-foreground text-center text-sm"
      >
        {message}
      </Text>
      {onRetry !== undefined && (
        <Button variant="outline" onPress={onRetry}>
          <ButtonIcon as={actionIcons.retry} />
          <ButtonText>{t('errors.retry')}</ButtonText>
        </Button>
      )}
    </View>
  );
}
