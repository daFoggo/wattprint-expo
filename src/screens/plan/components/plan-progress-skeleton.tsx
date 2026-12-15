import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ListGroup } from '@/components/shared/list-group';
import { SegmentedControl } from '@/components/shared/segmented-control';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';

/** `PlanProgress` before the plan arrives: the result card, the view switch, the usage card and the actions. */
export function PlanProgressSkeleton() {
  const { t } = useTranslation();
  return (
    <>
      <Skeleton>
        <Card>
          <View className="flex-row items-center justify-between gap-2">
            <Bone className="h-5 w-28" />
            <Bone className="h-6 w-20" />
          </View>
          <Bone className="h-[42px] w-56" />
          <Bone className="h-5 w-40" />
          <Bone className="h-2 w-full" />
        </Card>
      </Skeleton>
      <SegmentedControl
        value="day"
        onChange={() => undefined}
        options={[
          { value: 'day', label: t('plan.byDay') },
          { value: 'week', label: t('plan.byWeek') },
          { value: 'actions', label: t('plan.byAction') },
        ]}
      />
      <Card>
        <Text bold>{t('plan.usage')}</Text>
        <Skeleton className="gap-3">
          <View className="h-32 flex-row items-end gap-2">
            {['h-20', 'h-28', 'h-16', 'h-24', 'h-32', 'h-20', 'h-24'].map((height, index) => (
              <Bone key={index} className={`flex-1 rounded-lg ${height}`} />
            ))}
          </View>
          <View className="flex-row justify-between">
            <Bone className="h-4 w-12" />
            <Bone className="h-4 w-12" />
          </View>
          <Bone className="h-5 w-40" />
        </Skeleton>
      </Card>
      <Skeleton>
        <ListGroup>
          {[0, 1].map((row) => (
            <View key={row} className="min-h-14 flex-row items-center gap-3 px-4 py-2">
              <View className="flex-1 gap-1">
                <Bone className="h-6 w-36" />
                <Bone className="h-5 w-44" />
              </View>
              <Bone className="h-4 w-20" />
            </View>
          ))}
        </ListGroup>
      </Skeleton>
    </>
  );
}
