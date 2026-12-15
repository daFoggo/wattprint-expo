import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useMappingHelper } from '@shopify/flash-list';

import { ActivityRunRow } from '@/features/energy/components/activity-run-row';
import { ListGroup } from '@/components/shared/list-group';
import { Text } from '@/components/ui/text';
import { type ActivityHour } from '@/features/energy/activity';
import { formatNumber, formatVnDayLabel, vnDayKey } from '@/lib/format';
import { useLocale } from '@/i18n/use-locale';

export function ActivityHourRow({
  item,
  types,
  today,
}: {
  item: ActivityHour;
  types: ReadonlyMap<string, string>;
  today: string;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { getMappingKey } = useMappingHelper();
  const hourLabel = (hour: number) => {
    const time = formatVnDayLabel(hour, locale, { hour: '2-digit', minute: '2-digit' });
    return vnDayKey(hour) === today ? time : t('now.yesterdayHour', { time });
  };

  return (
    <View className="gap-2 pt-3">
      <View className="flex-row items-baseline justify-between px-2">
        <Text size="sm" bold accessibilityRole="header" className="text-foreground">
          {hourLabel(item.hour)}
        </Text>
        <Text size="sm" className="text-muted-foreground">
          {t('now.hourRuns', {
            count: item.runs.length,
            kwh: t('plan.kwh', {
              kwh: formatNumber(item.kwh, locale, { maximumFractionDigits: 2 }),
            }),
          })}
        </Text>
      </View>
      <ListGroup>
        {item.runs.map((run, index) => (
          <ActivityRunRow
            key={getMappingKey(`${run.device}.${run.start}`, index)}
            run={run}
            type={types.get(run.device) ?? 'unknown'}
            onPress={() => router.push({ pathname: '/devices/[id]', params: { id: run.device } })}
          />
        ))}
      </ListGroup>
    </View>
  );
}
