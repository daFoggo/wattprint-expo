import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Text } from '@/components/ui/text';
import { ActionRow, ListGroup } from '@/components/shared/list-group';
import { SectionLabel } from '@/components/shared/section-label';
import { AlertCircleIcon, CheckCircleIcon } from '@/components/ui/icon';
import { alertCopy, alertTime, excessMoney, signalOf } from '@/features/alerts/presentation';
import type { Alert } from '@/features/alerts/schemas';
import { formatVnDayLabel, vnDayKey } from '@/lib/format';
import { useLocale } from '@/i18n/use-locale';

import { AlertSheet } from './alert-sheet';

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
  const { t } = useTranslation();
  const locale = useLocale();
  const [openId, setOpenId] = useState<string | null>(null);
  if (!alerts.length) return null;

  const when = (alert: Alert) => {
    // A daily home's stamp is when the batch ran, not when anything happened: the day alone.
    if (daily)
      return formatVnDayLabel(vnDayKey(alert.ts), locale, { day: 'numeric', month: 'short' });
    const at = Date.parse(String(alert.payload.at));
    return alertTime(Number.isFinite(at) ? at : alert.ts, locale);
  };
  const open = alerts.find((alert) => alert.id === openId);

  return (
    <View className="gap-2">
      <SectionLabel>{t('alerts.compare.section')}</SectionLabel>
      <ListGroup>
        {alerts.map((alert) => {
          const resolved = alert.status === 'resolved';
          return (
            <ActionRow
              key={alert.id}
              icon={resolved ? CheckCircleIcon : AlertCircleIcon}
              tone={resolved ? undefined : 'warning'}
              title={t(`alerts.signal.${signalOf(alert)}`)}
              subtitle={
                <Text size="sm" numberOfLines={1} className="text-muted-foreground">
                  {resolved ? `${when(alert)} · ${t('alerts.resolved')}` : when(alert)}
                </Text>
              }
              value={excessMoney(alert, locale)}
              onPress={() => setOpenId(alert.id)}
            />
          );
        })}
      </ListGroup>

      {open ? (
        <AlertSheet
          alert={open}
          title={t(`alerts.signal.${signalOf(open)}`)}
          meta={[when(open), excessMoney(open, locale)].filter(Boolean).join(' · ')}
          body={alertCopy(open, t, locale, daily).body}
          homeId={homeId}
          canWrite={canWrite}
          onClose={() => setOpenId(null)}
        />
      ) : null}
    </View>
  );
}
