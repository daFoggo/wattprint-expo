import { vnMidnight } from '@/lib/time';
import type { PowerSeriesData } from '@/features/energy/schemas';

const now = vnMidnight('2026-11-21');
const points = [
  { ts: vnMidnight('2026-11-01'), watts: 400 },
  { ts: now, watts: 600 },
];
export const powerRangeFixtures = {
  month: {
    range: 'month',
    now,
    points,
    coarsened: false,
    averageWatts: 500,
    usual: null,
    deltaVsUsual: null,
  },
  quarter: {
    range: 'quarter',
    now,
    points,
    coarsened: false,
    averageWatts: 500,
    usual: null,
    deltaVsUsual: null,
  },
} satisfies Record<'month' | 'quarter', PowerSeriesData>;
