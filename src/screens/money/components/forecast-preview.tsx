import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { PreviewState } from '@/components/states/preview-state';
import { ForecastHeadlineCard } from '@/screens/money/components/forecast-headline-card';
import {
  ForecastCumulativeCard,
  ForecastCumulativeContent,
} from '@/screens/money/components/forecast-cumulative-card';
import {
  SAMPLE_FORECAST,
  buildSampleForecastChart,
  SAMPLE_FORECAST_USED_KWH,
  SAMPLE_FORECAST_VS_LAST,
} from '@/screens/money/preview-data';

export function ForecastPreview() {
  const { t } = useTranslation();
  return (
    <PreviewState title={t('money.needSevenDays')}>
      <View className="gap-4">
        <ForecastHeadlineCard forecast={SAMPLE_FORECAST} vsLast={SAMPLE_FORECAST_VS_LAST} />
        <ForecastCumulativeCard>
          <ForecastCumulativeContent
            chart={buildSampleForecastChart()}
            periodStart={SAMPLE_FORECAST.periodStart}
            periodEnd={SAMPLE_FORECAST.periodEnd}
            usedKwh={SAMPLE_FORECAST_USED_KWH}
            forecastKwh={SAMPLE_FORECAST.kwh}
          />
        </ForecastCumulativeCard>
      </View>
    </PreviewState>
  );
}
