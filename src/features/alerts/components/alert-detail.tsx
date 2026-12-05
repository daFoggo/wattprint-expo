import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetScrollView,
} from '@/components/ui/actionsheet';
import { Button, ButtonText } from '@/components/ui/button';
import { Heading } from '@/components/ui/heading';
import type { Alert } from '@/features/alerts/schemas';

type Props = {
  alert: Alert;
  onClose: () => void;
  onOpenDevice?: () => void;
  onFeedback?: (feedback: NonNullable<Alert['feedback']>) => void;
};

export function AlertDetail({ alert, onClose, onOpenDevice, onFeedback }: Props) {
  const { t } = useTranslation();

  return (
    <Actionsheet isOpen onClose={onClose}>
      <ActionsheetBackdrop />
      <ActionsheetContent>
        <ActionsheetScrollView contentContainerClassName="gap-3">
          <Heading size="lg" accessibilityRole="header">
            {alert.title}
          </Heading>
          {onOpenDevice && (
            <Button variant="outline" onPress={onOpenDevice}>
              <ButtonText>{t('alerts.openDevice')}</ButtonText>
            </Button>
          )}
          {onFeedback && (
            <View className="flex-row gap-2">
              <Button
                variant={alert.feedback === 'up' ? 'default' : 'outline'}
                className="flex-1"
                accessibilityState={{ selected: alert.feedback === 'up' }}
                onPress={() => onFeedback('up')}
              >
                <ButtonText>{t('alerts.correct')}</ButtonText>
              </Button>
              <Button
                variant={alert.feedback === 'down' ? 'default' : 'outline'}
                className="flex-1"
                accessibilityState={{ selected: alert.feedback === 'down' }}
                onPress={() => onFeedback('down')}
              >
                <ButtonText>{t('alerts.incorrect')}</ButtonText>
              </Button>
            </View>
          )}
          <Button variant="ghost" onPress={onClose}>
            <ButtonText>{t('alerts.close')}</ButtonText>
          </Button>
        </ActionsheetScrollView>
      </ActionsheetContent>
    </Actionsheet>
  );
}
