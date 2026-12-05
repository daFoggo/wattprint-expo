import type { CurrentBill } from '@/features/billing/schemas';
import type { Device } from '@/features/devices/schemas';
import { withMoney } from '@/screens/shared/device-money';

export function roomCosts(devices: Device[], bill: CurrentBill) {
  const costs = new Map<string | null, number>();

  for (const { room, cost } of withMoney(devices, bill)) {
    costs.set(room, (costs.get(room) ?? 0) + cost);
  }

  return [...costs.entries()]
    .map(([room, cost]) => ({ room, cost }))
    .sort((a, b) => b.cost - a.cost);
}
