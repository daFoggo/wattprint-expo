import { QueryClient } from '@tanstack/react-query';

import { currentBillQuery } from '@/features/billing/queries';
import { devicesQuery } from '@/features/devices/queries';

import { withMoney } from './device-money';

test('allocates the mock bill by kWh and ranks every device by estimated cost', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  const [devices, bill] = await Promise.all([
    client.query(devicesQuery()),
    client.query(currentBillQuery()),
  ]);
  const ranked = withMoney([...devices].reverse(), bill);
  const costs = ranked.map(({ cost }) => cost);
  expect(costs).toEqual([318_000, 146_000, 103_000, 97_000, 84_000, 38_000, 32_000, 24_000]);
  expect(Math.abs(costs.reduce((sum, cost) => sum + cost, 0) - bill.costToDate)).toBeLessThan(1000);
  expect(ranked.reduce((sum, { share }) => sum + share, 0)).toBeCloseTo(1);
  expect(ranked[0].forecast).toBe(Math.round((ranked[0].share * bill.forecastCost) / 1000) * 1000);
  expect(withMoney(devices.slice(0, 1), { ...bill, kwhToDate: 0 })[0]).toMatchObject({
    cost: 0,
    share: 0,
  });
});
