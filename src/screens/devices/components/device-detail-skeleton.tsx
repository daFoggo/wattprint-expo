import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { SCREEN } from '@/components/layout/spacing';
import { DeviceIcon } from '@/components/shared/device-icon';
import { InfoRow, ListGroup } from '@/components/shared/list-group';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { Card } from '@/components/ui/card';
import { Heading } from '@/components/ui/heading';
import { AlertCircleIcon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import type { Device } from '@/features/devices/schemas';

export function DetailSkeleton({
  summary,
  granularity,
  watchAction,
}: {
  summary?: Device;
  granularity: 'daily' | 'hourly';
  watchAction: 'visible' | 'hidden';
}) {
  const { t } = useTranslation();
  const daily = granularity === 'daily';
  const stats = daily
    ? [t('devices.stats.period')]
    : [t('devices.stats.avgOn'), t('devices.stats.period')];

  return (
    <View className={SCREEN}>
      <Card>
        <View className="flex-row items-center gap-4">
          {summary ? (
            <>
              <DeviceIcon type={summary.catalogType ?? summary.type} size="lg" />
              <View className="min-w-0 flex-1 gap-1">
                <Heading size="xl" accessibilityRole="header">
                  {summary.name}
                </Heading>
                {summary.room ? (
                  <Text size="sm" className="text-muted-foreground">
                    {summary.room}
                  </Text>
                ) : null}
              </View>
            </>
          ) : (
            <Skeleton className="flex-1 flex-row items-center gap-4">
              <Bone className="size-20 rounded-2xl" />
              <View className="flex-1 gap-2">
                <Bone className="h-7 w-2/3" />
                <Bone className="h-5 w-1/3" />
              </View>
            </Skeleton>
          )}
        </View>
      </Card>

      {watchAction === 'visible' ? (
        <ListGroup>
          <InfoRow
            icon={AlertCircleIcon}
            title={t('alerts.device.title')}
            trailing="chevron"
            value={
              <Skeleton>
                <Bone className="h-5 w-16" />
              </Skeleton>
            }
          />
        </ListGroup>
      ) : null}

      <View className="flex-row gap-3">
        {stats.map((label) => (
          <Card key={label} size="sm" className="flex-1">
            <Text size="xs" className="text-muted-foreground">
              {label}
            </Text>
            <Skeleton className="gap-3">
              <Bone className="h-7 w-2/3" />
              <Bone className="h-4" />
            </Skeleton>
          </Card>
        ))}
      </View>

      <Card>
        <View className="gap-1">
          <Heading size="md" accessibilityRole="header">
            {t('devices.dailyChart.title')}
          </Heading>
          <Skeleton>
            <Bone className="h-4 w-40" />
          </Skeleton>
        </View>
        <Skeleton className="gap-3">
          <Bone className="h-32 rounded-2xl" />
          <Bone className="h-4" />
        </Skeleton>
      </Card>

      {!daily ? (
        <ListGroup>
          <View className="min-h-14 flex-row items-center gap-3 px-4 py-2">
            <View className="flex-1 gap-1">
              <Text size="md" className="text-foreground font-semibold">
                {t('devices.runs.rowTitle')}
              </Text>
              <Skeleton>
                <Bone className="h-5 w-24" />
              </Skeleton>
            </View>
          </View>
        </ListGroup>
      ) : null}
    </View>
  );
}

/** The forecast card on its way: verdict, week summary, seven bars and their key. */
export function DeviceForecastSkeleton() {
  const { t } = useTranslation();
  return (
    <Card>
      <Heading size="md" accessibilityRole="header">
        {t('devices.forecast.title')}
      </Heading>
      <Skeleton className="gap-3">
        <View className="gap-1">
          <Bone className="h-7 w-3/4" />
          <Bone className="h-5 w-1/2" />
          <Bone className="h-4" />
        </View>
        <View className="flex-row gap-2">
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <View key={i} className="flex-1 items-center gap-1">
              <Bone className="h-4 w-full" />
              <Bone className="h-24 w-6 rounded-lg" />
              <Bone className="h-4 w-full" />
            </View>
          ))}
        </View>
        <Bone className="h-4 w-48" />
      </Skeleton>
    </Card>
  );
}
