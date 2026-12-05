import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Trans, useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BarChart } from '@/components/bar-chart';
import { DetailHeader } from '@/components/detail-header';
import { DeviceIcon } from '@/components/device-icon';
import { EyebrowCard } from '@/components/eyebrow-card';
import { Headline, HeadlineEm } from '@/components/headline';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { LoadingState } from '@/components/states/loading-state';
import { OfflineState } from '@/components/states/offline-state';
import { Button, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { alertsQuery } from '@/features/alerts/queries';
import { currentBillQuery } from '@/features/billing/queries';
import { deviceQuery } from '@/features/devices/queries';
import type { Device } from '@/features/devices/schemas';
import { homeQuery } from '@/features/household/queries';
import { planQuery } from '@/features/plan/queries';
import { ApiError } from '@/lib/errors';
import { formatMoneyShort, formatNumber } from '@/lib/format';
import { NoHome } from '@/screens/no-home';
import { withMoney } from '@/screens/shared/device-money';

import { DeviceActivity } from './device-activity';

export function DeviceDetail({ id }: { id: string }) {
  const { t, i18n } = useTranslation();
  const { bottom } = useSafeAreaInsets();
  const home = useQuery(homeQuery());
  const detail = useQuery(deviceQuery(id));
  const bill = useQuery(currentBillQuery());
  const { data: plan } = useQuery(planQuery());
  const { data: inbox } = useQuery(alertsQuery());
  const missing = [home, detail, bill].filter((query) => query.data === undefined);
  const failed = missing.filter((query) => query.isError);
  const backToDevices = () => router.dismissTo('/devices');
  const onBack = () => (router.canGoBack() ? router.back() : backToDevices());

  let content;
  if (home.data === null) {
    content = <NoHome />;
  } else if (!detail.data && detail.error instanceof ApiError && detail.error.status === 404) {
    content = (
      <EmptyState title={t('devices.notFound')}>
        <Button onPress={backToDevices}>
          <ButtonText>{t('devices.backToList')}</ButtonText>
        </Button>
      </EmptyState>
    );
  } else if (failed.length > 0) {
    content = (
      <ErrorState
        error={failed[0].error}
        onRetry={() => {
          for (const query of failed) void query.refetch();
        }}
      />
    );
  } else if (missing.some((query) => query.isPaused)) {
    content = <OfflineState />;
  } else if (!home.data || !detail.data || !bill.data) {
    content = <LoadingState />;
  } else {
    const device = detail.data;
    const daily = home.data.detail === 'daily';
    const currentBill = bill.data;
    const { cost, forecast: forecastCost } = withMoney([device], currentBill)[0];
    const money = formatMoneyShort(cost, i18n.language);
    const forecast = formatMoneyShort(forecastCost, i18n.language);
    const suggestion = plan?.suggestions.find((item) => item.deviceId === id);
    const anomalies = inbox?.alerts.filter(
      (item) => item.kind === 'anomaly' && item.deviceId === id,
    );
    const watts =
      device.on && device.watts !== null
        ? t('devices.watts', { value: formatNumber(device.watts, i18n.language) })
        : t(device.on === false ? 'devices.off' : 'devices.unavailable');
    const bars = device.dailyKwh.map(({ date, kwh }, index) => ({
      key: date,
      value: kwh,
      current: index + 1 === currentBill.day,
    }));
    const energy = t('devices.kwh', {
      value: formatNumber(device.todayKwh, i18n.language, { maximumFractionDigits: 1 }),
    });

    content = (
      <>
        <View className="items-center gap-4 py-5">
          <DeviceIcon type={device.type} size="lg" />
          <Headline>
            <Trans
              i18nKey="devices.period"
              values={{ money: device.confidence === 'low' ? `≈${money}` : money }}
              components={{ em: <HeadlineEm /> }}
            />
          </Headline>
        </View>

        <View className="flex-row gap-3">
          <View className="flex-1">
            <EyebrowCard eyebrow={t('devices.today')}>
              <Text size="2xl" bold>
                {energy}
              </Text>
            </EyebrowCard>
          </View>
          {!daily && device.on !== null ? (
            <View className="flex-1">
              <EyebrowCard eyebrow={t('devices.now')}>
                <Text size="2xl" bold>
                  {watts}
                </Text>
              </EyebrowCard>
            </View>
          ) : null}
        </View>

        <EyebrowCard eyebrow={t(daily ? 'devices.daily' : 'devices.days')}>
          <BarChart bars={bars} accessibilityLabel={t('devices.energyChart')} />
        </EyebrowCard>

        {!daily ? <DeviceActivity power24h={device.power24h} cycles={device.cycles} /> : null}

        <EyebrowCard eyebrow={t('devices.forecast')}>
          <Text size="2xl" bold>
            {forecast}
          </Text>
        </EyebrowCard>

        {anomalies && anomalies.length > 0 ? (
          <EyebrowCard eyebrow={t('devices.anomalies')} href="/alerts">
            {anomalies.map((anomaly) => (
              <Text key={anomaly.id}>{anomaly.title}</Text>
            ))}
          </EyebrowCard>
        ) : null}

        <DeviceAbout type={device.type} room={device.room} confidence={device.confidence} />

        {suggestion ? (
          <Button
            onPress={() => router.push({ pathname: '/plan', params: { pick: suggestion.id } })}
          >
            <ButtonText>{t('devices.makePlan')}</ButtonText>
          </Button>
        ) : null}
        {home.data.role !== 'viewer' ? (
          <Button
            variant={suggestion ? 'outline' : 'default'}
            onPress={() => router.push({ pathname: '/alerts/new', params: { device: id } })}
          >
            <ButtonText>{t('devices.watch')}</ButtonText>
          </Button>
        ) : null}
      </>
    );
  }

  return (
    <ScrollView
      className="bg-background flex-1"
      contentContainerClassName="grow gap-4 px-4"
      contentContainerStyle={{ paddingBottom: bottom + 16 }}
    >
      <DetailHeader title={detail.data?.name} backLabel={t('devices.back')} onBack={onBack} />
      {content}
    </ScrollView>
  );
}

function DeviceAbout({ type, room, confidence }: Pick<Device, 'type' | 'room' | 'confidence'>) {
  const { t } = useTranslation();
  return (
    <EyebrowCard eyebrow={t('devices.about')}>
      {[
        [t('devices.type'), t(`devices.types.${type}`)],
        [t('devices.room'), room ?? t('devices.unavailable')],
        [t('devices.confidence'), t(`devices.levels.${confidence}`)],
      ].map(([label, value]) => (
        <View key={label} className="flex-row flex-wrap justify-between gap-2">
          <Text className="text-muted-foreground">{label}</Text>
          <Text bold>{value}</Text>
        </View>
      ))}
    </EyebrowCard>
  );
}
