import type { TFunction } from 'i18next';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { SheetHeader } from '@/components/shared/sheet-header';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
} from '@/components/ui/actionsheet';
import { Button, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useMarkSeen } from '@/features/alerts/hooks/use-alert-mutations';
import { isModelAlert } from '@/features/alerts/presentation';
import type { Alert } from '@/features/alerts/schemas';
import { formatNumber } from '@/lib/format';
import { showSnackbar } from '@/stores/snackbar-store';

import { AlertFeedback } from './alert-feedback';

const signals = ['long_run', 'odd_hour', 'denser'] as const;
export const signalOf = (alert: Alert) =>
  signals.find((s) => s === alert.payload.signal) ?? 'daily';

/** "This time" against "Usually" as two bars: the gap is read before any figure. */
function Comparison({ alert, locale }: { alert: Alert; locale: string }) {
  const { t } = useTranslation();
  const signal = signalOf(alert);
  const value = Number(alert.payload.value);
  const usual = Number(alert.payload.usual);
  // For an odd hour `usual` is a share of days, not an amount to set against this run.
  if (signal === 'odd_hour' || !(value > 0) || !(usual >= 0)) return null;
  const show = (n: number) =>
    signal === 'denser'
      ? formatNumber(n, locale, { style: 'percent' })
      : t(`alerts.compare.${signal}`, { value: formatNumber(n, locale) });
  const max = Math.max(value, usual);
  return (
    <View className="gap-3">
      {(
        [
          ['now', value, 'bg-warning'],
          ['usual', usual, 'bg-neutral'],
        ] as const
      ).map(([key, n, tone]) => (
        <View key={key} className="gap-1">
          <View className="flex-row justify-between">
            <Text size="sm" className="text-muted-foreground">
              {t(`alerts.compare.${key}`)}
            </Text>
            <Text size="sm" className="text-foreground font-semibold tabular-nums">
              {show(n)}
            </Text>
          </View>
          <View className="bg-muted h-3 overflow-hidden rounded-full">
            <View className={`h-3 rounded-full ${tone}`} style={{ width: `${(n / max) * 100}%` }} />
          </View>
        </View>
      ))}
    </View>
  );
}

export const signalLabel = (alert: Alert, t: TFunction) =>
  t(`alerts.signal.${alert.kind === 'device_anomaly' ? signalOf(alert) : 'daily'}`);

/** A model alert's sentence is its whole title: a row names what it is about instead. */
export const rowTitle = (alert: Alert, title: string, t: TFunction) =>
  isModelAlert(alert) ? (alert.device?.name ?? t('alerts.wholeHome')) : title;

export const excessMoney = (alert: Alert, locale: string) => {
  const vnd = Number(alert.payload.excess_vnd);
  return vnd > 0 ? `+${formatNumber(Math.round(vnd), locale)} ₫` : undefined;
};

/** One alert in full: rows stay short, the figures, explanation and actions wait here. */
export function AlertSheet({
  alert,
  title,
  meta,
  body,
  homeId,
  canWrite,
  onClose,
  children,
}: {
  alert: Alert;
  title: string;
  meta?: string;
  body: string;
  homeId: string;
  canWrite: boolean;
  onClose: () => void;
  children?: ReactNode;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const seen = useMarkSeen(homeId);
  // Two bars replace the sentence wherever the payload has both figures.
  const compared =
    alert.kind === 'device_anomaly' &&
    signalOf(alert) !== 'odd_hour' &&
    Number(alert.payload.value) > 0;
  return (
    <Actionsheet isOpen onClose={onClose}>
      <ActionsheetBackdrop />
      <ActionsheetContent>
        <ActionsheetDragIndicatorWrapper>
          <ActionsheetDragIndicator />
        </ActionsheetDragIndicatorWrapper>
        <SheetHeader title={title} onClose={onClose} closeLabel={t('alerts.close')} />
        <View className="w-full gap-4 px-6 pb-6">
          {meta ? (
            <Text size="sm" className="text-muted-foreground text-center">
              {meta}
            </Text>
          ) : null}
          {compared ? (
            <Comparison alert={alert} locale={locale} />
          ) : (
            <Text size="md" className="text-foreground">
              {body}
            </Text>
          )}
          {isModelAlert(alert) ? (
            <AlertFeedback key={alert.id} alert={alert} homeId={homeId} canWrite={canWrite} />
          ) : null}
          {canWrite && alert.status === 'open' ? (
            <Button
              isDisabled={seen.isPending}
              onPress={() =>
                seen.mutate(alert.id, { onError: () => showSnackbar(t('alerts.writeFailed')) })
              }
            >
              <ButtonText>{t('alerts.markSeen')}</ButtonText>
            </Button>
          ) : null}
          {children}
        </View>
      </ActionsheetContent>
    </Actionsheet>
  );
}
