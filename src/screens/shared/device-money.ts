import type { CurrentBill } from '@/features/billing/schemas';
import type { Device } from '@/features/devices/schemas';

export function withMoney(devices: Device[], bill: CurrentBill) {
  return devices
    .map((device) => {
      const share = bill.kwhToDate > 0 ? device.periodKwh / bill.kwhToDate : 0;
      const thousands = (value: number) => Math.round(value / 1000) * 1000;
      // The forecast takes the same share of the tiered house forecast, so screens agree.
      const forecast = thousands(share * bill.forecastCost);
      return { ...device, cost: thousands(share * bill.costToDate), forecast, share };
    })
    .sort((a, b) => b.cost - a.cost);
}
