import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ActionRow, ListGroup, RowChevron } from '@/components/shared/list-group';
import { SegmentedControl } from '@/components/shared/segmented-control';
import { Bone, Skeleton } from '@/components/states/skeleton';

export type Tab = 'inbox' | 'watching';

export function AlertsTabs({ value, onChange }: { value: Tab; onChange: (tab: Tab) => void }) {
  const { t } = useTranslation();
  return (
    <SegmentedControl
      value={value}
      onChange={onChange}
      options={[
        { value: 'inbox', label: t('alerts.inbox') },
        { value: 'watching', label: t('alerts.watching') },
      ]}
    />
  );
}

/** One alert: its own group, a device tile and two lines. */
export function AlertRowSkeleton() {
  return (
    <ListGroup>
      <View className="min-h-14 flex-row items-center gap-3 px-4 py-2">
        <Skeleton className="flex-1 flex-row items-center gap-3">
          <Bone className="size-12 rounded-2xl" />
          <View className="flex-1 gap-1">
            <Bone className="h-6 w-40" />
            <Bone className="h-5 w-24" />
          </View>
        </Skeleton>
        <RowChevron />
      </View>
    </ListGroup>
  );
}

/** The day heading and alert rows of the inbox, or the watch rows and the link under them. */
export function AlertsPendingBody({ tab, canWrite }: { tab: Tab; canWrite: boolean }) {
  const { t } = useTranslation();
  return tab === 'inbox' ? (
    <View className="gap-2 px-4">
      <Skeleton className="pt-2">
        <Bone className="h-5 w-32" />
      </Skeleton>
      <AlertRowSkeleton />
      <AlertRowSkeleton />
      <AlertRowSkeleton />
    </View>
  ) : (
    <View className="gap-3 px-4">
      <ListGroup>
        {[0, 1, 2].map((row) => (
          <View key={row} className="min-h-14 flex-row items-center gap-3 px-4 py-2">
            <Skeleton className="flex-1 flex-row items-center gap-3">
              <View className="flex-1 gap-1">
                <Bone className="h-6 w-36" />
                <Bone className="h-5 w-44" />
              </View>
              <Bone className="h-6 w-20" />
            </Skeleton>
            <RowChevron />
          </View>
        ))}
      </ListGroup>
      {canWrite ? (
        <ListGroup>
          <ActionRow
            title={t('alerts.automatic')}
            onPress={() => router.push('/settings/notifications')}
          />
        </ListGroup>
      ) : null}
    </View>
  );
}
