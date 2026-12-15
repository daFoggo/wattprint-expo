import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ListGroup } from '@/components/shared/list-group';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';

export function UsageSkeleton({ mode }: { mode: 'day' | 'week' | 'cycle' }) {
  const { t } = useTranslation();
  const label = mode === 'cycle' ? 'stats.usage.cycleTotal' : 'stats.usage.dayAverage';

  return (
    <>
      <Card>
        <Text size="sm" className="text-muted-foreground">
          {t(label)}
        </Text>
        <Skeleton className="gap-3">
          <Bone className="h-[42px] w-32" />
          <View className="gap-2">
            <Bone className="h-40 rounded-2xl" />
            <Bone className="h-4" />
          </View>
          <Bone className="h-4 w-32" />
        </Skeleton>
      </Card>
      {mode !== 'cycle' ? (
        <View className="gap-2">
          {mode === 'day' ? (
            <Text size="sm" className="text-muted-foreground px-2 font-semibold">
              {t('stats.usage.recentDays')}
            </Text>
          ) : (
            <Skeleton className="px-2">
              <Bone className="h-5 w-32" />
            </Skeleton>
          )}
          <Skeleton>
            <ListGroup>
              {Array.from({ length: 7 }, (_, i) => (
                <View key={i} className="min-h-14 flex-row items-center gap-3 px-4 py-2">
                  <View className="flex-1 gap-1">
                    <Bone className="h-6 w-24" />
                    {mode === 'week' ? <Bone className="h-5 w-40" /> : null}
                  </View>
                  <Bone className="h-6 w-16" />
                </View>
              ))}
            </ListGroup>
          </Skeleton>
        </View>
      ) : null}
    </>
  );
}
