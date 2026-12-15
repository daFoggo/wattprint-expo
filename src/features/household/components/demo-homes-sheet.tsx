import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Avatar } from '@/components/shared/avatar';
import { Banner } from '@/components/shared/banner';
import { ActionRow, ListGroup, RowChevron } from '@/components/shared/list-group';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { OfflineState } from '@/components/states/offline-state';
import { ActionsheetScrollView } from '@/components/ui/actionsheet';
import { BottomSheet, BottomSheetHeader } from '@/components/shared/bottom-sheet';
import { Icon, LockIcon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { demoHomesQuery } from '@/features/household/queries';
import { errorMessage } from '@/lib/errors';

type DemoHomesSheetProps = {
  open: boolean;
  onClose: () => void;
  onSelect: (homeKey: string) => void;
  isPending?: boolean;
};

// Uses the last two words so prefixes like "Nhà" or "Căn hộ" do not all collapse to the same initial.
function homeInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    const lastTwo = words.slice(-2);
    return `${lastTwo[0]![0] ?? ''}${lastTwo[1]![0] ?? ''}`.toUpperCase();
  }
  return name.trim().slice(0, 2).toUpperCase();
}

function DemoHomesSkeleton() {
  return (
    <View className="w-full px-4 pb-6">
      <ListGroup>
        {[0, 1, 2].map((row) => (
          <View key={row} className="min-h-16 flex-row items-center gap-3 px-4 py-2">
            <Skeleton className="flex-1 flex-row items-center gap-3">
              <Bone className="size-10" />
              <View className="flex-1 gap-1">
                <Bone className="h-6 w-36" />
                <Bone className="h-5 w-20" />
              </View>
              <Bone className="h-6 w-20" />
            </Skeleton>
            <RowChevron />
          </View>
        ))}
      </ListGroup>
    </View>
  );
}

export function DemoHomesSheet({
  open,
  onClose,
  onSelect,
  isPending = false,
}: DemoHomesSheetProps) {
  const { t } = useTranslation();
  const query = useQuery({ ...demoHomesQuery(), enabled: open });
  const homes = query.data;

  let body;
  if (homes === undefined) {
    if (query.isError) {
      body = (
        <ErrorState
          className="flex-none py-8"
          error={query.error}
          onRetry={() => void query.refetch()}
        />
      );
    } else if (query.fetchStatus === 'paused') {
      body = <OfflineState className="flex-none py-8" />;
    } else {
      body = <DemoHomesSkeleton />;
    }
  } else if (homes.length === 0) {
    body = <EmptyState className="flex-none py-8" title={t('auth.demo.empty')} />;
  } else {
    body = (
      <ActionsheetScrollView className="w-full" contentContainerClassName="gap-3 px-4 pb-6">
        {query.isError ? <Banner tone="error">{errorMessage(query.error, t)}</Banner> : null}
        <ListGroup>
          {homes.map((home) => {
            const subtitle =
              home.devices.length > 0
                ? t('auth.demo.devices', { count: home.devices.length })
                : undefined;
            return (
              <ActionRow
                key={home.key}
                size="tall"
                leading={<Avatar initials={homeInitials(home.name)} />}
                title={home.name}
                subtitle={subtitle}
                value={
                  <View className="bg-muted flex-row items-center gap-1 rounded-full px-2 py-1">
                    <Icon as={LockIcon} size="2xs" className="text-muted-foreground" />
                    <Text size="xs" className="text-muted-foreground">
                      {t('auth.demo.readOnly')}
                    </Text>
                  </View>
                }
                trailing="chevron"
                disabled={isPending}
                onPress={() => onSelect(home.key)}
              />
            );
          })}
        </ListGroup>
      </ActionsheetScrollView>
    );
  }

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      accessibilityLabel={t('auth.demo.title')}
      contentClassName="pb-4"
    >
      <View className="w-full">
        <BottomSheetHeader
          title={t('auth.demo.title')}
          closeLabel={t('auth.demo.close')}
          onClose={onClose}
        />
      </View>
      {body}
    </BottomSheet>
  );
}
