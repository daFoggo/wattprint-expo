import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { EmptyState } from '@/components/states/empty-state';
import { Progress, ProgressFilledTrack } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { currentBillQuery } from '@/features/billing/queries';
import { devicesQuery } from '@/features/devices/queries';
import { formatMoneyShort } from '@/lib/format';

import { roomCosts } from './room-costs';
import { StatsDetail, StatsHome, StatsQuery } from './stats-layout';

export function Rooms() {
  const { t } = useTranslation();
  return (
    <StatsDetail title={t('stats.rooms')}>
      <StatsHome>{() => <RoomsContent />}</StatsHome>
    </StatsDetail>
  );
}

function RoomsContent() {
  const { t, i18n } = useTranslation();
  const devices = useQuery(devicesQuery());
  const bill = useQuery(currentBillQuery());

  return (
    <StatsQuery query={devices}>
      {(items) => (
        <StatsQuery query={bill}>
          {(currentBill) => {
            const rooms = roomCosts(items, currentBill);
            const max = rooms[0]?.cost ?? 0;
            if (max === 0) return <EmptyState />;

            return rooms.map(({ room, cost }) => (
              <View key={room === null ? 'unassigned' : `room-${room}`} className="gap-2">
                <View className="flex-row flex-wrap justify-between gap-2">
                  <Text bold>{room ?? t('stats.unassigned')}</Text>
                  <Text>{formatMoneyShort(cost, i18n.language)}</Text>
                </View>
                <Progress
                  size="lg"
                  value={(cost / max) * 100}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                >
                  <ProgressFilledTrack />
                </Progress>
              </View>
            ));
          }}
        </StatsQuery>
      )}
    </StatsQuery>
  );
}
