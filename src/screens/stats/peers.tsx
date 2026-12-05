import { useQuery } from '@tanstack/react-query';
import { Trans, useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Headline, HeadlineEm } from '@/components/headline';
import { EmptyState } from '@/components/states/empty-state';
import { Progress, ProgressFilledTrack } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { peersQuery } from '@/features/energy/queries';
import { formatNumber } from '@/lib/format';

import { StatsDetail, StatsHome, StatsQuery } from './stats-layout';

export const comparison = (deltaPct: number) =>
  deltaPct < 0 ? 'Less' : deltaPct > 0 ? 'More' : 'Same';

export function Peers() {
  const { t } = useTranslation();
  return (
    <StatsDetail title={t('stats.peers')}>
      <StatsHome>{() => <PeersContent />}</StatsHome>
    </StatsDetail>
  );
}

function PeersContent() {
  const { t, i18n } = useTranslation();
  const query = useQuery(peersQuery());

  return (
    <StatsQuery query={query}>
      {({ deltaPct, groupSize, percentile }) =>
        groupSize === 0 ? (
          <EmptyState />
        ) : (
          <View className="gap-5">
            <Headline>
              <Trans
                i18nKey={`stats.peersHeadline${comparison(deltaPct)}`}
                values={{
                  pct: formatNumber(Math.abs(deltaPct) / 100, i18n.language, { style: 'percent' }),
                }}
                components={{ em: <HeadlineEm /> }}
              />
            </Headline>
            <Progress size="lg" value={percentile} accessibilityLabel={t('stats.percentile')}>
              <ProgressFilledTrack />
            </Progress>
            <Text size="sm" className="text-muted-foreground">
              {t('stats.households', {
                count: groupSize,
                value: formatNumber(groupSize, i18n.language),
              })}
            </Text>
          </View>
        )
      }
    </StatsQuery>
  );
}
