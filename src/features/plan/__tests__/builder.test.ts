import {
  buildCreatePlanInput,
  buildOpportunities,
  isCycleMatched,
  remainingPlanDays,
  standbyOpportunity,
  summarizeSelection,
} from '@/features/plan/builder';

const tiers = [
  { fromKwh: 0, toKwh: 50, price: 1000 },
  { fromKwh: 50, toKwh: null, price: 2000 },
];

test('accepts only a matching current cycle, including the final day', () => {
  const bill = { periodStart: '2026-11-15', periodEnd: '2026-12-14' };
  const basis = { periodEnd: '2026-12-14' };
  expect(isCycleMatched(bill, bill, basis, '2026-12-14')).toBe(true);
  expect(isCycleMatched(bill, bill, basis, '2026-12-15')).toBe(false);
  expect(isCycleMatched(bill, { ...bill, periodStart: '2026-11-16' }, basis, '2026-12-14')).toBe(
    false,
  );
  expect(remainingPlanDays('2026-12-05', '2026-12-14')).toBe(10);
});

test('combines a localized device action and a standby cut at the marginal tiers', () => {
  const advice = buildOpportunities(
    [
      {
        deviceId: 'fridge-id',
        name: 'Fridge',
        errorPct: 20,
        explain: { usualKwhDay: 3 },
        advice: [{ key: 'fridge_check', savedKwh: 5, savedAmount: 10000, avoidsTier: null }],
      },
    ],
    () => 'Check the fridge',
  );
  const standby = standbyOpportunity(25, 10, 'Standby', 80, 60, tiers, 0.1);
  const summary = summarizeSelection(
    [...advice, standby],
    ['fridge-id.fridge_check', standby.id],
    60,
    tiers,
    0.1,
    10,
    null,
  );
  expect(summary).toMatchObject({
    delta: 11,
    low: 10,
    high: 12,
    tier: 2,
    avoidsTier: true,
    signal: null,
    before: 77000,
    after: 53900,
    amount: 23100,
  });
  expect(buildCreatePlanInput('2026-12-05', summary.selected)).toEqual({
    start_on: '2026-12-05',
    actions: [
      {
        device_id: 'fridge-id',
        key: 'fridge_check',
        label: 'Check the fridge',
        kwh: 5,
        amount: 10000,
        baseline: 3,
        watts: null,
      },
      {
        device_id: null,
        key: 'always_on',
        label: 'Standby',
        kwh: 6,
        amount: 13200,
        baseline: 80,
        watts: 25,
      },
    ],
  });
});
