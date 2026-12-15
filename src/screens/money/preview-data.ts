import type { ForecastChartData } from '@/features/billing/forecast';
import type { BillForecast, PastBill } from '@/features/billing/schemas';

const CYCLE_DAYS = 30;
const ACTUAL_DAYS = 18;
const REMAINING_DAYS = CYCLE_DAYS - ACTUAL_DAYS;

export const SAMPLE_FORECAST_USED_KWH = 168;
export const SAMPLE_FORECAST_VS_LAST = 0.06;

export const SAMPLE_FORECAST: BillForecast = {
  periodStart: '2026-11-15',
  periodEnd: '2026-12-14',
  kwh: 280,
  amount: 735_000,
  tier: 4,
  next: {
    tier: 5,
    fromKwh: 300,
    pricePerKwh: 3350,
    on: '2026-12-13',
    probability: 0.65,
  },
  basisDays: 28,
  asOf: '2026-12-02',
  method: 'context',
  modelVersion: 'sample',
  kwhP10: 258,
  kwhP50: 280,
  kwhP90: 305,
  amountP10: 660_000,
  amountP90: 815_000,
  change: null,
  accuracy: null,
  simulated: [],
};

export function buildSampleForecastChart(): ForecastChartData {
  const actualSeries: (number | null)[] = Array.from({ length: CYCLE_DAYS }, (_, i) =>
    i < ACTUAL_DAYS ? Math.round(((i + 1) / ACTUAL_DAYS) * SAMPLE_FORECAST_USED_KWH) : null,
  );

  const lastActualIndex = ACTUAL_DAYS - 1;

  const projectedSeries: (number | null)[] = Array.from({ length: CYCLE_DAYS }, (_, i) => {
    if (i < lastActualIndex) return null;
    const ratio = (i - lastActualIndex) / REMAINING_DAYS;
    return SAMPLE_FORECAST_USED_KWH + (SAMPLE_FORECAST.kwh - SAMPLE_FORECAST_USED_KWH) * ratio;
  });

  const bandPoints = Array.from({ length: CYCLE_DAYS }, (_, i) => {
    if (i < lastActualIndex) return null;
    const ratio = (i - lastActualIndex) / REMAINING_DAYS;
    return {
      low:
        SAMPLE_FORECAST_USED_KWH +
        ((SAMPLE_FORECAST.kwhP10 ?? SAMPLE_FORECAST.kwh) - SAMPLE_FORECAST_USED_KWH) * ratio,
      high:
        SAMPLE_FORECAST_USED_KWH +
        ((SAMPLE_FORECAST.kwhP90 ?? SAMPLE_FORECAST.kwh) - SAMPLE_FORECAST_USED_KWH) * ratio,
    };
  });

  const comparisonSeries: (number | null)[] = Array.from({ length: CYCLE_DAYS }, (_, i) =>
    Math.round(((i + 1) / CYCLE_DAYS) * 264),
  );

  return {
    series: actualSeries,
    projected: projectedSeries,
    band: { points: bandPoints, tone: 'primary' },
    comparison: { values: comparisonSeries, style: 'solid' },
    highlightIndex: lastActualIndex,
  };
}

export const SAMPLE_PAST_BILLS: PastBill[] = [
  {
    periodStart: '2026-07-15',
    periodEnd: '2026-08-14',
    month: '2026-07',
    kwh: 295,
    cost: 782_000,
    coverage: 1,
    tariffStraddle: false,
  },
  {
    periodStart: '2026-08-15',
    periodEnd: '2026-09-14',
    month: '2026-08',
    kwh: 268,
    cost: 695_000,
    coverage: 1,
    tariffStraddle: false,
  },
  {
    periodStart: '2026-09-15',
    periodEnd: '2026-10-14',
    month: '2026-09',
    kwh: 245,
    cost: 621_000,
    coverage: 1,
    tariffStraddle: false,
  },
  {
    periodStart: '2026-10-15',
    periodEnd: '2026-11-14',
    month: '2026-10',
    kwh: 262,
    cost: 676_000,
    coverage: 1,
    tariffStraddle: false,
  },
];
