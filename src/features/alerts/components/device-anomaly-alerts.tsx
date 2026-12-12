import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Banner } from '@/components/banner';
import { Button, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useMarkSeen } from '@/features/alerts/hooks/use-alert-mutations';
import { alertCopy } from '@/features/alerts/presentation';
import type { Alert } from '@/features/alerts/schemas';
import { showSnackbar } from '@/stores/snackbar-store';

import { AlertFeedback } from './alert-feedback';

export function DeviceAnomalyAlerts({
  alerts,
  homeId,
  daily,
  canWrite,
}: {
  alerts: readonly Alert[];
  homeId: string;
  daily: boolean;
  canWrite: boolean;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const seen = useMarkSeen(homeId);
  if (!alerts.length) return null;

  return (
    <View className="gap-3">
      {alerts.map((alert) => {
        const copy = alertCopy(alert, t, locale, daily);
        const resolved = alert.status === 'resolved';
        return (
          <View key={alert.id} className="gap-2">
            <Banner tone={resolved ? 'success' : 'warning'}>{copy.title}</Banner>
            <Text size="sm" className="text-muted-foreground">
              {copy.body}
            </Text>
            {resolved ? (
              <Text size="sm" className="text-muted-foreground">
                {t('alerts.resolved')}
              </Text>
            ) : null}
            <AlertFeedback alert={alert} homeId={homeId} canWrite={canWrite} />
            {canWrite && alert.status === 'open' ? (
              <Button
                size="sm"
                variant="outline"
                isDisabled={seen.isPending}
                onPress={() =>
                  seen.mutate(alert.id, { onError: () => showSnackbar(t('alerts.writeFailed')) })
                }
              >
                <ButtonText>{t('alerts.markSeen')}</ButtonText>
              </Button>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}
