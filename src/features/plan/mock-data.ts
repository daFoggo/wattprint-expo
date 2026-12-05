import { z } from 'zod';

import { planHistoryItemSchema, planRecordSchema, planSchema } from './schemas';

export const plan = planSchema.parse({
  status: 'running',
  suggestions: [
    {
      id: 'reduce-water-heater',
      deviceId: 'water-heater',
      kind: 'device',
      label: 'Hạ bình nóng lạnh 5°C',
      savingLow: 20_000,
      savingHigh: 25_000,
    },
    {
      id: 'reduce-bedroom-ac',
      deviceId: 'bedroom-ac',
      kind: 'device',
      label: 'Tăng điều hòa phòng ngủ lên 1°C',
      savingLow: 12_000,
      savingHigh: 16_000,
    },
    {
      id: 'reduce-standby',
      deviceId: null,
      kind: 'standby',
      label: 'Giảm điện chờ',
      savingLow: 4_000,
      savingHigh: 8_000,
    },
  ],
  running: {
    id: 'plan-december',
    startDate: '2026-11-28',
    endDate: '2026-12-14',
    target: 41_000,
    saved: 18_000,
    weeks: [
      {
        days: [
          { date: '2026-11-28', saved: 1500 },
          { date: '2026-11-29', saved: 2100 },
          { date: '2026-11-30', saved: 2300 },
          { date: '2026-12-01', saved: 1900 },
          { date: '2026-12-02', saved: 2600 },
          { date: '2026-12-03', saved: 2300 },
          { date: '2026-12-04', saved: 2800 },
        ],
      },
      { days: [{ date: '2026-12-05', saved: 2500 }] },
    ],
    devices: [
      { deviceId: 'bedroom-ac', saved: 11_000 },
      { deviceId: 'water-heater', saved: 7000 },
    ],
  },
});

export const emptyPlan = planSchema.parse({ status: 'none', suggestions: [], running: null });

export const planRecords = z.array(planRecordSchema).parse([
  {
    id: 'plan-november',
    startDate: '2026-11-10',
    endDate: '2026-11-23',
    saved: 36_000,
    target: 35_000,
    mine: true,
    actions: [plan.suggestions[0], plan.suggestions[2]],
    devices: [
      { deviceId: 'water-heater', saved: 26_000 },
      { deviceId: 'bedroom-ac', saved: 6000 },
    ],
    weeks: [
      {
        days: [
          { date: '2026-11-12', saved: 6000 },
          { date: '2026-11-16', saved: 10_000 },
        ],
      },
      {
        days: [
          { date: '2026-11-19', saved: 8500 },
          { date: '2026-11-23', saved: 11_500 },
        ],
      },
    ],
  },
  {
    id: 'plan-october',
    startDate: '2026-10-12',
    endDate: '2026-10-25',
    saved: 22_000,
    target: 27_000,
    mine: false,
    actions: [plan.suggestions[1], plan.suggestions[2]],
    devices: [{ deviceId: 'bedroom-ac', saved: 17_000 }],
    weeks: [
      {
        days: [
          { date: '2026-10-13', saved: 4900 },
          { date: '2026-10-18', saved: 6100 },
        ],
      },
      {
        days: [
          { date: '2026-10-21', saved: 5200 },
          { date: '2026-10-25', saved: 5800 },
        ],
      },
    ],
  },
]);

export const planHistory = z.array(planHistoryItemSchema).parse(planRecords);
