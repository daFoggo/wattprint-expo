import { View } from 'react-native';

import { ListGroup } from '@/components/shared/list-group';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';

export function ForecastPending({ lead }: { lead?: string }) {
  return (
    <View className="flex-row items-center gap-2">
      {lead ? (
        <Text size="sm" className="text-muted-foreground">
          {lead}
        </Text>
      ) : null}
      <Skeleton>
        <Bone className="h-5 w-24" />
      </Skeleton>
    </View>
  );
}

export function RoomsSkeleton() {
  return (
    <Skeleton className="gap-4">
      <Card>
        <Bone className="h-5 w-40" />
        <Bone className="h-[42px] w-32" />
        <Bone className="h-2.5" />
        <View className="gap-2">
          {[0, 1, 2, 3].map((i) => (
            <View key={i} className="flex-row items-center justify-between gap-2">
              <Bone className="h-5 w-28" />
              <Bone className="h-5 w-20" />
            </View>
          ))}
        </View>
        <Bone className="h-4 w-3/4" />
      </Card>
      <ListGroup>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} className="min-h-16 flex-row items-center gap-3 px-4 py-2">
            <Bone className="size-12 rounded-2xl" />
            <View className="flex-1 gap-1">
              <Bone className="h-6 w-28" />
              <Bone className="h-5 w-40" />
            </View>
            <View className="items-end">
              <Bone className="h-6 w-16" />
              <Bone className="h-4 w-8" />
            </View>
          </View>
        ))}
      </ListGroup>
    </Skeleton>
  );
}
