import type { TFunction } from 'i18next';

import type { Plan, PlanDay } from '@/features/plan/schemas';

const SAMPLE_AC_ID = 'sample-ac';

// The preview always shows day 10 of the sample plan.
export const SAMPLE_PLAN_TODAY = '2026-12-10';

const SAMPLE_PLAN_DAYS: PlanDay[] = [
  {
    date: '2026-12-01',
    expected: 9.4,
    actual: 7.9,
    devices: { [SAMPLE_AC_ID]: { expected: 4.0, actual: 2.9 } },
    away: false,
  },
  {
    date: '2026-12-02',
    expected: 9.6,
    actual: 8.1,
    devices: { [SAMPLE_AC_ID]: { expected: 4.1, actual: 3.0 } },
    away: false,
  },
  {
    date: '2026-12-03',
    expected: 9.2,
    actual: 8.4,
    devices: { [SAMPLE_AC_ID]: { expected: 3.8, actual: 3.2 } },
    away: false,
  },
  {
    date: '2026-12-04',
    expected: 9.8,
    actual: 8.0,
    devices: { [SAMPLE_AC_ID]: { expected: 4.2, actual: 3.0 } },
    away: false,
  },
  {
    date: '2026-12-05',
    expected: 9.5,
    actual: 7.8,
    devices: { [SAMPLE_AC_ID]: { expected: 4.0, actual: 2.8 } },
    away: false,
  },
  {
    date: '2026-12-06',
    expected: 9.7,
    actual: 8.2,
    devices: { [SAMPLE_AC_ID]: { expected: 4.2, actual: 3.1 } },
    away: false,
  },
  {
    date: '2026-12-07',
    expected: 9.3,
    actual: 8.5,
    devices: { [SAMPLE_AC_ID]: { expected: 3.9, actual: 3.3 } },
    away: false,
  },
  {
    date: '2026-12-08',
    expected: 9.6,
    actual: 7.9,
    devices: { [SAMPLE_AC_ID]: { expected: 4.1, actual: 2.9 } },
    away: false,
  },
  {
    date: '2026-12-09',
    expected: 9.4,
    actual: 8.0,
    devices: { [SAMPLE_AC_ID]: { expected: 4.0, actual: 2.9 } },
    away: false,
  },
  {
    date: '2026-12-10',
    expected: 9.5,
    actual: 8.2,
    devices: { [SAMPLE_AC_ID]: { expected: 4.1, actual: 3.0 } },
    away: false,
  },
];

export function samplePlan(t: TFunction): Plan {
  return {
    id: 'sample-plan',
    startOn: '2026-12-01',
    endOn: '2026-12-20',
    modelVersion: 'sample',
    sigma: 1.2,
    forecastKwh: 280,
    status: 'active',
    days: SAMPLE_PLAN_DAYS,
    actions: [
      {
        deviceId: SAMPLE_AC_ID,
        key: 'heater_setpoint',
        label: t('plan.sampleActionAc'),
        kwh: 20,
        amount: 54_000,
        baseline: 4.0,
        watts: null,
      },
      {
        deviceId: null,
        key: 'always_on',
        label: t('plan.standby'),
        kwh: 8,
        amount: 21_600,
        baseline: 85,
        watts: 17,
      },
    ],
  };
}
