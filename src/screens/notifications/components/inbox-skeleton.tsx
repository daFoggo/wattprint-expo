import { View } from 'react-native';

import { ListGroup } from '@/components/shared/list-group';
import { Bone, Skeleton } from '@/components/states/skeleton';

/** One day group: its heading, then tall rows with a tile, two lines and the time. */
export function InboxSkeleton() {
  return (
    <Skeleton className="gap-2">
      <View className="px-2">
        <Bone className="h-5 w-20" />
      </View>
      <ListGroup>
        {[0, 1, 2, 3].map((row) => (
          <View key={row} className="min-h-16 flex-row items-center gap-3 px-4 py-2">
            <Bone className="size-10 rounded-2xl" />
            <View className="flex-1 gap-1">
              <Bone className="h-6 w-40" />
              <Bone className="h-5 w-52" />
            </View>
            <Bone className="h-4 w-10" />
          </View>
        ))}
      </ListGroup>
    </Skeleton>
  );
}
