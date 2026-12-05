import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CollapsingScrollView } from '@/components/collapsing-scroll-view';
import { EyebrowCard } from '@/components/eyebrow-card';
import { Headline, HeadlineEm } from '@/components/headline';
import { SegmentedControl } from '@/components/segmented-control';
import { EmptyState } from '@/components/states/empty-state';
import { Text } from '@/components/ui/text';
import { currentBillQuery } from '@/features/billing/queries';
import { devicesQuery } from '@/features/devices/queries';
import { UsageChart } from '@/features/energy/components/usage-chart';
import { peersQuery, seriesQuery, standbyQuery } from '@/features/energy/queries';
import type { EnergyRange, EnergySeries } from '@/features/energy/schemas';
import type { Home } from '@/features/household/schemas';
import { formatNumber } from '@/lib/format';
import { HeaderActions } from '@/screens/app-header/header-actions';

import { comparison } from './peers';
import { roomCosts } from './room-costs';
import { StatsHome, StatsQuery } from './stats-layout';

const ranges: EnergyRange[] = ['day', 'week', 'month', 'quarter'];

export function Stats() {
  const { t } = useTranslation();
  return (
    <CollapsingScrollView
      title={t('tabs.stats')}
      action={<HeaderActions />}
      contentContainerClassName="grow gap-4 px-4 pb-6"
    >
      <StatsHome>{({ detail }) => <StatsContent detail={detail} />}</StatsHome>
    </CollapsingScrollView>
  );
}

function StatsContent({ detail }: { detail: Home['detail'] }) {
  const { t } = useTranslation();
  const [selected, setSelected] = useState<EnergyRange>('month');
  const range = detail === 'daily' && selected === 'day' ? 'week' : selected;
  const query = useQuery(seriesQuery(range));
  const options = ranges
    .filter((value) => detail === 'hourly' || value !== 'day')
    .map((value) => ({ value, label: t(`stats.range.${value}`) }));

  return (
    <>
      <StatsQuery query={query}>
        {(series) =>
          series.points.some(({ kwh }) => kwh > 0) ? (
            <>
              <UsageHeadline series={series} />
              <View className="-mx-4">
                <UsageChart series={series} range={range} />
              </View>
            </>
          ) : (
            <EmptyState title={t('stats.noUsage')} className="flex-none" />
          )
        }
      </StatsQuery>
      <View className="gap-2">
        <SegmentedControl value={range} options={options} onChange={setSelected} />
        {detail === 'daily' ? (
          <Text size="sm" className="text-muted-foreground">
            {t('stats.daily')}
          </Text>
        ) : null}
      </View>
      <StatsCards detail={detail} />
    </>
  );
}

function UsageHeadline({ series: { totalKwh, previousKwh } }: { series: EnergySeries }) {
  const { t, i18n } = useTranslation();
  if (previousKwh === 0) {
    return (
      <Headline>
        <HeadlineEm>
          {t('stats.energy', {
            value: formatNumber(totalKwh, i18n.language, { maximumFractionDigits: 1 }),
          })}
        </HeadlineEm>
      </Headline>
    );
  }

  const delta = (totalKwh - previousKwh) / previousKwh;
  const key =
    Math.round(Math.abs(delta) * 100) === 0
      ? 'stats.same'
      : delta < 0
        ? 'stats.less'
        : 'stats.more';
  return (
    <Headline>
      <Trans
        i18nKey={key}
        values={{ pct: formatNumber(Math.abs(delta), i18n.language, { style: 'percent' }) }}
        components={{ em: <HeadlineEm /> }}
      />
    </Headline>
  );
}

function StatsCards({ detail }: { detail: Home['detail'] }) {
  const { t, i18n } = useTranslation();
  const { data: peers } = useQuery(peersQuery());
  const { data: standby } = useQuery(standbyQuery());
  const { data: devices } = useQuery(devicesQuery());
  const { data: bill } = useQuery(currentBillQuery());
  const topRoom = devices && bill ? roomCosts(devices, bill)[0] : undefined;
  const dailyStandby = standby?.daily.at(-1);
  const standbyValue =
    detail === 'hourly' && standby
      ? t('stats.watts', { value: formatNumber(standby.watts, i18n.language) })
      : dailyStandby
        ? t('stats.energy', {
            value: formatNumber(dailyStandby.kwh, i18n.language, { maximumFractionDigits: 2 }),
          })
        : null;

  return (
    <View className="gap-3">
      {peers && peers.groupSize > 0 ? (
        <EyebrowCard eyebrow={t('stats.peers')} href="/stats/peers">
          <Text size="lg" bold>
            {t(`stats.peers${comparison(peers.deltaPct)}`, {
              pct: formatNumber(Math.abs(peers.deltaPct) / 100, i18n.language, {
                style: 'percent',
              }),
            })}
          </Text>
        </EyebrowCard>
      ) : null}
      {standby && standby.daily.length > 0 && standbyValue ? (
        <EyebrowCard eyebrow={t('stats.standby')} href="/stats/standby">
          <Text size="lg" bold>
            {standbyValue}
          </Text>
        </EyebrowCard>
      ) : null}
      {topRoom && topRoom.cost > 0 ? (
        <EyebrowCard eyebrow={t('stats.rooms')} href="/stats/rooms">
          <Text size="lg" bold>
            {topRoom.room ?? t('stats.unassigned')}
          </Text>
        </EyebrowCard>
      ) : null}
    </View>
  );
}
