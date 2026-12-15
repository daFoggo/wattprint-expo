import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import type { DeviceForecasts } from '@/features/billing/device-forecast-schemas';
import type { Device, DeviceDetail } from '@/features/devices/schemas';

export const sampleDevices: Device[] = [
  {
    id: 'other-id',
    name: 'Chưa rõ',
    type: 'unknown',
    catalogType: 'other',
    room: null,
    on: null,
    watts: null,
    todayKwh: 1.4,
    periodKwh: 120,
    confidence: 'low',
  },
  {
    id: 'fridge-id',
    name: 'Tủ lạnh',
    type: 'fridge',
    catalogType: 'fridge_freezer',
    room: 'Bếp',
    on: false,
    watts: 0,
    todayKwh: 1.5,
    periodKwh: 40,
    confidence: 'high',
  },
  {
    id: 'ac-id',
    name: 'Điều hòa phòng ngủ',
    type: 'ac',
    catalogType: 'ac',
    room: 'Phòng ngủ',
    on: true,
    watts: 820,
    todayKwh: 4.5,
    periodKwh: 100,
    confidence: 'high',
  },
];

export const baseMs = Date.parse('2026-12-10T01:00:00Z'); // 08:00 VN
export const sampleDetail: DeviceDetail = {
  id: 'ac-id',
  name: 'Điều hòa phòng ngủ',
  type: 'ac',
  catalogType: 'ac',
  room: 'Phòng ngủ',
  on: true,
  watts: 820,
  todayKwh: 4.5,
  periodKwh: 100,
  confidence: 'high',
  typicalW: 1100,
  tip: 'Set to 26 C',
  avgOnW: 910,
  peakW: 1350,
  homeShare: 0.41,
  days: [
    { date: '2026-12-08', kwh: 3.1, peakW: 1150, longestMin: 90 },
    { date: '2026-12-09', kwh: 4.0, peakW: 1200, longestMin: 110 },
    { date: '2026-12-10', kwh: 4.5, peakW: 1350, longestMin: 120 },
  ],
  power: [
    { ts: baseMs, watts: 0 },
    { ts: baseMs + 5 * 60_000, watts: 880 },
    { ts: baseMs + 10 * 60_000, watts: 920 },
    { ts: baseMs + 15 * 60_000, watts: 0 },
  ],
  cycles: [
    { start: baseMs + 5 * 60_000, end: baseMs + 50 * 60_000, kwh: 0.72 },
    { start: baseMs + 120 * 60_000, end: null, kwh: 0.35 },
  ],
};

export const sampleForecasts: DeviceForecasts = {
  periodEnd: '2026-12-31',
  asOf: '2026-12-11',
  devices: [
    {
      deviceId: 'ac-id',
      name: 'Điều hòa phòng ngủ',
      type: 'ac',
      simulated: false,
      method: 'model',
      confidence: 'high',
      errorPct: 8.5,
      backtestDays: 28,
      nextDays: [
        { date: '2026-12-11', kwh: 4.8, kwhP10: 3.8, kwhP90: 5.9, amount: 14_400 },
        { date: '2026-12-12', kwh: 5.2, kwhP10: 4.1, kwhP90: 6.4, amount: 15_600 },
      ],
      kwh: 96,
      kwhP10: 82,
      kwhP90: 112,
      amount: 288_000,
      explain: {
        usualKwhDay: 4.0,
        forecastKwhDay: 5.0,
        explainable: true,
        factors: [
          {
            key: 'temperature',
            kwhDay: 0.8,
            amount: 2400,
            now: 34.5,
            before: 30.2,
            recentTemp: null,
            usualTemp: null,
          },
        ],
        busiest: { date: '2026-12-12', kwh: 5.2, kwhP10: 4.1, kwhP90: 6.4, amount: 15_600 },
      },
      advice: [
        {
          key: 'fewer_runs',
          savedKwh: 6.5,
          savedAmount: 19_500,
          avoidsTier: 6,
          params: { runs_per_week: 5, kwh_per_run: 1.3 },
        },
      ],
    },
  ],
};

export function makeClient() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });
  client.setQueryData(['profile', 'me'], {
    id: 'u1',
    email: 'user@example.com',
    fullName: 'Minh An',
  });
  return client;
}

export function wrap(ui: React.ReactElement, client: QueryClient) {
  return render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>{ui}</GluestackUIProvider>
    </QueryClientProvider>,
  );
}
