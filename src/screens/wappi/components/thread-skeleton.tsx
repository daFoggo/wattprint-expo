import { View } from 'react-native';

import { Bone, Skeleton } from '@/components/states/skeleton';

/** A saved chat on its way: a question on the right, its answer on the left, twice. */
export function ThreadSkeleton() {
  return (
    <Skeleton className="flex-1 justify-end">
      {[0, 1].map((i) => (
        <View key={i} className="gap-4 px-4 pb-4">
          <Bone className="h-10 w-1/2 self-end rounded-3xl rounded-br-md" />
          <Bone className="h-24 w-4/5 rounded-3xl rounded-bl-md" />
        </View>
      ))}
    </Skeleton>
  );
}
