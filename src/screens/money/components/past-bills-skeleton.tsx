import { View } from 'react-native';

import { ListGroup } from '@/components/shared/list-group';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { Card } from '@/components/ui/card';

/** The history on its way: average card with the selected bill and chart, then one row per cycle. */
export function PastBillsSkeleton() {
  return (
    <Skeleton className="gap-4">
      <Card>
        <Bone className="h-5 w-40" />
        <Bone className="h-[42px] w-40" />
        <View className="border-border gap-1 border-t pt-3">
          <View className="flex-row justify-between gap-2">
            <Bone className="h-5 w-28" />
            <Bone className="h-5 w-20" />
          </View>
          <View className="flex-row justify-between gap-2">
            <Bone className="h-4 w-40" />
            <Bone className="h-6 w-14" />
          </View>
        </View>
        <View className="gap-2 pt-1">
          <Bone className="h-32 rounded-2xl" />
          <Bone className="h-4" />
        </View>
      </Card>
      <ListGroup>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} className="min-h-14 flex-row items-center gap-3 px-4 py-2">
            <View className="flex-1 gap-1">
              <Bone className="h-6 w-28" />
              <Bone className="h-5 w-20" />
            </View>
            <View className="items-end">
              <Bone className="h-6 w-16" />
              <Bone className="h-4 w-10" />
            </View>
          </View>
        ))}
      </ListGroup>
    </Skeleton>
  );
}
