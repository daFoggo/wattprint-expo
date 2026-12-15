import { View } from 'react-native';

import { ListGroup, RowChevron } from '@/components/shared/list-group';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { Icon } from '@/components/ui/icon';
import { DevicesIcon } from '@/components/shared/icons';

/** The session rows and the "sign out others" button. */
export function SessionsSkeleton() {
  return (
    <View className="gap-6 px-4 pt-2">
      <ListGroup>
        {[0, 1, 2].map((row) => (
          <View key={row} className="min-h-16 flex-row items-center gap-3 px-4 py-2">
            <Icon as={DevicesIcon} size="xl" className="text-primary-strong" />
            <Skeleton className="flex-1 flex-row items-center gap-3">
              <View className="flex-1 gap-1">
                <Bone className="h-6 w-32" />
                <Bone className="h-5 w-44" />
              </View>
            </Skeleton>
            <RowChevron />
          </View>
        ))}
      </ListGroup>
      <Skeleton>
        <Bone className="h-12 w-full" />
      </Skeleton>
    </View>
  );
}
