import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { devicesQuery } from '@/features/devices/queries';
import type { RunningPlan } from '@/features/plan/schemas';
import { formatMoneyShort } from '@/lib/format';

export function PlanDeviceResults({ results }: { results: RunningPlan['devices'] }) {
  const { t, i18n } = useTranslation();
  const { data } = useQuery(devicesQuery());
  const rows = results.flatMap(({ deviceId, saved }) => {
    const device = data?.find(({ id }) => id === deviceId);
    return device ? [{ device, saved }] : [];
  });
  if (rows.length === 0) return null;

  return (
    <Card className="gap-3">
      <Text size="xs" bold className="text-primary-strong uppercase">
        {t('plan.devices')}
      </Text>
      {rows.map(({ device, saved }) => (
        <View key={device.id} className="flex-row justify-between gap-3">
          <Text className="flex-1">{device.name}</Text>
          <Text>{formatMoneyShort(saved, i18n.language)}</Text>
        </View>
      ))}
    </Card>
  );
}
