import type { Tone } from '@/components/charts/stack-bar';
import { pricePerKwh } from '@/lib/domain/pricing';

export type RoomDevice = {
  id: string;
  name: string;
  room: string | null;
  type: string;
  monthKwh: number;
  monthAmount: number;
  /** Expected remaining cost from now to the end of the cycle (`/billing/devices/forecast`). */
  forecastRemaining?: number | null;
};

export const selectRoomDevices = (
  devices: readonly {
    id: string;
    name: string;
    room: string | null;
    catalogType?: string;
    type: string;
    periodKwh: number;
  }[],
) =>
  devices.map(({ id, name, room, catalogType, type, periodKwh }) => ({
    id,
    name,
    room,
    type: catalogType ?? type,
    monthKwh: periodKwh,
  }));

export type RoomCategory = {
  id: string;
  label: string;
  value: number;
  /** Expected remaining cost from now to the end of the cycle, or null if any child lacks one. */
  forecastRemaining: number | null;
  deviceType?: string;
  children?: RoomCategory[];
};

/**
 * This month's cost by room: devices that share a room become one category opening into them,
 * a room with one device is named by its room, a device with no room stands alone.
 * `byRoom` is false when no room opens into devices, so the view speaks of devices and every
 * category is named by its device.
 */
export function roomSpending(devices: readonly RoomDevice[]): {
  data: RoomCategory[];
  byRoom: boolean;
} {
  const rooms = new Map<string, RoomDevice[]>();
  for (const d of devices) {
    if (d.monthAmount <= 0) continue;
    const key = d.room ?? d.id;
    const list = rooms.get(key);
    if (list) list.push(d);
    else rooms.set(key, [d]);
  }
  const byRoom = [...rooms.values()].some((list) => list.length > 1);
  const data: RoomCategory[] = [...rooms.entries()]
    .map(([room, list]): RoomCategory => {
      if (list.length === 1) {
        const only = list[0];
        return {
          id: only.id,
          label: (byRoom ? only.room : null) ?? only.name,
          value: only.monthAmount,
          forecastRemaining: only.forecastRemaining ?? null,
          deviceType: only.type,
        };
      }
      const allHaveForecast = list.every((d) => d.forecastRemaining != null);
      return {
        id: room,
        label: room,
        value: list.reduce((s, d) => s + d.monthAmount, 0),
        forecastRemaining: allHaveForecast
          ? list.reduce((s, d) => s + (d.forecastRemaining ?? 0), 0)
          : null,
        children: list
          .map((d): RoomCategory => ({
            id: d.id,
            label: d.name,
            value: d.monthAmount,
            forecastRemaining: d.forecastRemaining ?? null,
            deviceType: d.type,
          }))
          .sort((a, b) => b.value - a.value),
      };
    })
    .sort((a, b) => b.value - a.value);
  return { data, byRoom };
}

/** `byRoom` above, before a price is known: only devices that used power this cycle are listed. */
export function sharesRoom(devices: readonly { room?: string | null; monthKwh: number }[]) {
  const rooms = devices.flatMap(({ room, monthKwh }) => (room && monthKwh > 0 ? [room] : []));
  return new Set(rooms).size < rooms.length;
}

export function buildRoomSpending(
  devices: readonly Omit<RoomDevice, 'monthAmount' | 'forecastRemaining'>[],
  bill: { amountTotal: number; kwh: number } | undefined,
  forecasts: readonly { deviceId: string; amount: number }[],
) {
  const forecastById = new Map(forecasts.map(({ deviceId, amount }) => [deviceId, amount]));
  const price = pricePerKwh(bill);
  const { data: categories, byRoom } = roomSpending(
    devices.map((device) => ({
      ...device,
      monthAmount: device.monthKwh * price,
      forecastRemaining: forecastById.get(device.id) ?? null,
    })),
  );
  return { categories, byRoom, totalAmount: categories.reduce((sum, item) => sum + item.value, 0) };
}

const TONES: readonly Tone[] = ['primary-strong', 'primary', 'grid', 'neutral'];

export function buildBarBreakdown(
  categories: readonly RoomCategory[],
  otherLabel: (count: number) => string,
): { key: string; label: string; value: number; tone: Tone }[] {
  if (categories.length <= 4) {
    return categories.map((c, index) => ({
      key: c.id,
      label: c.label,
      value: c.value,
      tone: TONES[index] ?? 'neutral',
    }));
  }
  const top = categories.slice(0, 3).map((c, index) => ({
    key: c.id,
    label: c.label,
    value: c.value,
    tone: TONES[index],
  }));
  const rest = categories.slice(3);
  const restValue = rest.reduce((sum, c) => sum + c.value, 0);
  const restCount = rest.reduce((sum, c) => sum + (c.children?.length ?? 1), 0);
  return [
    ...top,
    { key: 'other-devices', label: otherLabel(restCount), value: restValue, tone: 'neutral' },
  ];
}
