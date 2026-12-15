import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ListGroup, RowChevron } from '@/components/shared/list-group';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { Text } from '@/components/ui/text';
import { watchTemplateGroups as groups } from '@/features/alerts/templates';
/** The run chart of a device and the line under it. */
export function DevicePreviewSkeleton() {
  return (
    <Skeleton className="gap-3">
      <View className="h-32 flex-row items-end gap-2">
        {['h-20', 'h-28', 'h-16', 'h-24', 'h-32', 'h-20', 'h-24'].map((height, index) => (
          <Bone key={index} className={`flex-1 rounded-lg ${height}`} />
        ))}
      </View>
      <Bone className="h-5 w-56" />
    </Skeleton>
  );
}

/** The template list: a label and its rows for each group. */
export function TemplatesSkeleton() {
  const { t } = useTranslation();
  return groups.map((group) => (
    <View className="gap-1" key={group}>
      <Text size="sm" bold className="text-muted-foreground" accessibilityRole="header">
        {t(`alerts.add.groups.${group}`)}
      </Text>
      <ListGroup>
        {[0, 1].map((row) => (
          <View key={row} className="min-h-14 flex-row items-center gap-3 px-4 py-2">
            <Skeleton className="flex-1 flex-row items-center gap-3">
              <View className="flex-1 gap-1">
                <Bone className="h-6 w-36" />
                <Bone className="h-5 w-52" />
              </View>
            </Skeleton>
            <RowChevron />
          </View>
        ))}
      </ListGroup>
    </View>
  ));
}
