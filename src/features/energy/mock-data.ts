import { MOCK_NOW } from '@/lib/mock';

import { peersSchema, seriesSchema, standbySchema, type EnergyRange } from './schemas';

const hourMs = 3_600_000;
const dayMs = 24 * hourMs;
const now = MOCK_NOW.getTime();

const monthUsage = [
  12.1, 16.3, 15.6, 12.9, 18.1, 15.8, 13.9, 14.5, 17.4, 16.9, 15.6, 15.4, 13.3, 15.1, 12.4, 15.3,
  16.1, 11.9, 15.1, 13.9, 14.4,
];

const usage = {
  day: [
    0.4, 0.3, 0.3, 0.2, 0.2, 0.2, 0.2, 0.4, 0.6, 0.8, 0.5, 0.4, 0.5, 0.7, 1.2, 1, 0.8, 0.6, 0.5,
    0.4, 0.6, 1.2, 1.3, 1.1,
  ],
  week: monthUsage.slice(-7),
  month: monthUsage,
  quarter: [88, 92, 96, 102, 99, 105, 110, 97, 105, 112, 104.7, 105.4, 99.1],
} satisfies Record<EnergyRange, number[]>;

const interval = { day: hourMs, week: dayMs, month: dayMs, quarter: 7 * dayMs };

function pointsFor(range: EnergyRange, periodsBack: number) {
  const readings = usage[range];
  return readings.map((kwh, index) => {
    const stepsBack = readings.length - 1 - index + periodsBack * readings.length;
    return {
      at: new Date(now - stepsBack * interval[range]).toISOString(),
      kwh: periodsBack === 0 ? kwh : kwh / 0.95,
    };
  });
}

const sum = (points: { kwh: number }[]) => points.reduce((total, point) => total + point.kwh, 0);

function makeSeries(range: EnergyRange) {
  const points = pointsFor(range, 0);
  const previous = pointsFor(range, 1);
  return seriesSchema.parse({
    points,
    previous,
    totalKwh: sum(points),
    previousKwh: sum(previous),
  });
}

export const series = {
  day: makeSeries('day'),
  week: makeSeries('week'),
  month: makeSeries('month'),
  quarter: makeSeries('quarter'),
};

export const emptySeries = seriesSchema.parse({
  points: [],
  previous: [],
  totalKwh: 0,
  previousKwh: 0,
});

export const peers = peersSchema.parse({
  deltaPct: -12,
  percentile: 32,
  groupSize: 126,
  medianKwh: 354.5,
});

export const emptyPeers = peersSchema.parse({
  deltaPct: 0,
  percentile: 0,
  groupSize: 0,
  medianKwh: 0,
});

export const standby = standbySchema.parse({
  watts: 42,
  daily: [0.99, 1.02, 1.01, 0.98, 1.03, 1, 1.02].map((kwh, index, readings) => ({
    date: new Date(now - (readings.length - 1 - index) * dayMs).toISOString().slice(0, 10),
    kwh,
  })),
});

export const emptyStandby = standbySchema.parse({ watts: 0, daily: [] });
