import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { profileKeys } from '@/lib/profile-keys';
import type { DailyStatsData, PowerSeriesData, Cohort } from '@/features/energy/schemas';
import { vnMidnight as dateStart, DAY_MS as DAY } from '@/lib/time';
import { vnDayKey } from '@/lib/format';

export const NOW = Date.parse('2026-11-21T04:30:00Z'); // 2026-11-21 11:30 VN

export const powerDay: PowerSeriesData = {
  range: 'day',
  now: NOW,
  points: [
    { ts: Date.parse('2026-11-20T17:00:00Z'), watts: 500 },
    { ts: Date.parse('2026-11-21T00:00:00Z'), watts: 720 },
  ],
  coarsened: true,
  averageWatts: 610,
  usual: [500, 600],
  deltaVsUsual: 0.12,
};

export const powerWeek: PowerSeriesData = {
  range: 'week',
  now: NOW,
  points: [
    { ts: Date.parse('2026-11-15T00:00:00Z'), watts: 400 },
    { ts: Date.parse('2026-11-21T00:00:00Z'), watts: 600 },
  ],
  coarsened: false,
  averageWatts: 500,
  usual: null,
  deltaVsUsual: null,
};

// 65 consecutive days ending 2026-11-21 so daily trend, weekly compare and cycle compare all have data.
export const allDays = Array.from({ length: 65 }, (_, i) => ({
  date: vnDayKey(dateStart('2026-09-18') + i * DAY),
  value: i < 34 ? 10 : 12,
}));

export const baseline = allDays.slice(0, -1).map((d, i) => ({
  date: d.date,
  watts: 135 + (i % 5) * 5,
}));

export const dailyData: DailyStatsData = {
  now: NOW,
  byDay: false,
  days: allDays,
  baseline,
  today: { kwh: 6.5, typicalKwh: 6.0 },
};

export const sampleCohort: Cohort = {
  cohortKey: 'vn-apt',
  period: '2026-11-20',
  homes: 35,
  days: 30,
  p10: 130,
  p33: 187,
  p66: 274,
  p90: 403,
  kwh: 200,
};

export const sampleBill = {
  periodStart: '2026-11-01',
  kwh: 250,
  amountTotal: 750_000,
};

export const roomDevices = [
  {
    id: 'dev-ac',
    name: 'Điều hoà',
    room: 'Phòng ngủ',
    type: 'ac',
    catalogType: 'ac',
    periodKwh: 70,
  },
  { id: 'dev-tv', name: 'TV', room: 'Phòng ngủ', type: 'tv', catalogType: 'tv', periodKwh: 20 },
  {
    id: 'dev-fridge',
    name: 'Tủ lạnh',
    room: 'Bếp',
    type: 'fridge',
    catalogType: 'fridge',
    periodKwh: 30,
  },
];
export const roomForecasts = {
  status: 'available',
  data: {
    devices: [
      { deviceId: 'dev-ac', amount: 130_000 },
      { deviceId: 'dev-tv', amount: 40_000 },
    ],
  },
};

export function makeClient() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });
  client.setQueryData(profileKeys.me, {
    id: 'u1',
    email: 'an@example.com',
    full_name: 'An',
    status: 'active',
  });
  return client;
}

export function renderWithClient(ui: ReactNode, client: QueryClient) {
  return render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>{ui}</GluestackUIProvider>
    </QueryClientProvider>,
  );
}
