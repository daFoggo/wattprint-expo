import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { showSnackbar } from '@/stores/snackbar-store';

import { useAlertFeedback } from '@/features/alerts/hooks/use-alert-mutations';
import { type Alert, type Verdict } from '@/features/alerts/schemas';

const verdicts: Verdict[] = ['useful', 'not_anomaly'];

export function AlertFeedback({
  alert,
  homeId,
  canWrite,
}: {
  alert: Alert;
  homeId: string;
  canWrite: boolean;
}) {
  const { t } = useTranslation();
  const feedback = useAlertFeedback(homeId);
  const given = alert.feedback ?? (feedback.isSuccess ? feedback.variables.verdict : null);
  if (given) {
    return (
      <Text size="sm" className="text-muted-foreground">
        {t(given === 'useful' ? 'alerts.feedback.thanks' : 'alerts.feedback.noted')}
      </Text>
    );
  }
  if (!canWrite) return null;
  return (
    <View className="flex-row flex-wrap gap-2">
      {verdicts.map((verdict) => (
        <Button
          key={verdict}
          size="sm"
          variant="outline"
          isDisabled={feedback.isPending}
          onPress={() => {
            feedback.mutate(
              { id: alert.id, verdict },
              { onError: () => showSnackbar(t('alerts.writeFailed')) },
            );
          }}
        >
          <ButtonText>{t(`alerts.feedback.${verdict}`)}</ButtonText>
        </Button>
      ))}
    </View>
  );
}
