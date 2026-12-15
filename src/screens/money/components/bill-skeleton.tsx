import { SectionLabel } from '@/components/shared/section-label';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { EyebrowCard } from '@/components/shared/eyebrow-card';
import { ListGroup, ListRow } from '@/components/shared/list-group';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { Divider } from '@/components/ui/divider';

import { ForecastOverviewSkeleton } from '@/screens/money/components/forecast-overview';

/** The sections that wait for the running bill: this cycle, the tiers and the VAT list. */
export function BillSkeleton() {
  const { t } = useTranslation();
  return (
    <>
      <EyebrowCard eyebrow={t('money.thisCycleEyebrow')}>
        <Skeleton className="gap-3">
          <Bone className="h-5 w-3/4" />
          <Bone className="h-[42px] w-44" />
          <Bone className="h-2" />
          <Bone className="h-5 w-2/3" />
        </Skeleton>
        <Divider />
        <ForecastOverviewSkeleton />
      </EyebrowCard>

      <EyebrowCard eyebrow={t('money.tiersEyebrow')}>
        <Skeleton className="gap-3">
          <Bone className="h-[34px] w-2/3" />
          <View className="gap-2">
            <Bone className="h-[198px] rounded-2xl" />
            <Bone className="h-4" />
          </View>
          <Bone className="h-5 w-3/4" />
        </Skeleton>
      </EyebrowCard>

      <View className="gap-2">
        <SectionLabel>{t('money.how.vatTitle')}</SectionLabel>
        <ListGroup>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="min-h-14 flex-row items-center gap-3 px-4 py-2">
              <Bone className="size-3" />
              <View className="flex-1 gap-1">
                <Bone className="h-6 w-40" />
                <Bone className="h-5 w-32" />
              </View>
              <Bone className="h-6 w-20" />
            </Skeleton>
          ))}
          <ListRow
            title={t('money.how.subtotal')}
            value={
              <Skeleton>
                <Bone className="h-6 w-20" />
              </Skeleton>
            }
          />
          <Skeleton className="min-h-14 flex-row items-center justify-between gap-3 px-4 py-2">
            <Bone className="h-6 w-20" />
            <Bone className="h-6 w-20" />
          </Skeleton>
          <ListRow
            title={t('money.how.total')}
            value={
              <Skeleton>
                <Bone className="h-6 w-20" />
              </Skeleton>
            }
          />
        </ListGroup>
      </View>
    </>
  );
}
