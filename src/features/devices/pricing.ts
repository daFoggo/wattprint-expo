import { ApiError, errorCode } from '@/lib/errors';

import type { Device } from './schemas';

export function isUnmatchedDevice(device: Pick<Device, 'type' | 'catalogType'>): boolean {
  if (device.catalogType !== undefined) return device.catalogType === 'other';
  return device.type === 'unknown';
}

export function sortDevicesForList(devices: readonly Device[]): Device[] {
  return [...devices].sort((a, b) => {
    const aUnmatched = isUnmatchedDevice(a);
    const bUnmatched = isUnmatchedDevice(b);
    if (aUnmatched !== bUnmatched) return aUnmatched ? 1 : -1;
    if (b.periodKwh !== a.periodKwh) return b.periodKwh - a.periodKwh;
    return a.name.localeCompare(b.name);
  });
}

export function filterDevices(devices: readonly Device[], query: string): Device[] {
  const needle = query.trim().toLocaleLowerCase();
  if (!needle) return [...devices];
  return devices.filter(
    (device) =>
      device.name.toLocaleLowerCase().includes(needle) ||
      (device.room !== null && device.room.toLocaleLowerCase().includes(needle)),
  );
}

export function deviceShare(device: Pick<Device, 'periodKwh'>, totalKwh: number): number {
  if (totalKwh <= 0) return 0;
  return Math.min(1, Math.max(0, device.periodKwh / totalKwh));
}

export function isDeviceNotFound(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false;
  if (error.status === 422) return true;
  if (error.status !== 404) return false;
  return errorCode(error) !== 'home_not_found';
}

export type DeviceTipKey =
  | 'alwaysOn'
  | 'fridge'
  | 'kettle'
  | 'washer'
  | 'tv'
  | 'hifi'
  | 'dishwasher'
  | 'microwave'
  | 'toaster'
  | 'ac'
  | 'waterHeater'
  | 'riceCooker'
  | 'other';

const TIP_KEYS: Readonly<Record<string, DeviceTipKey>> = {
  always_on: 'alwaysOn',
  fridge_freezer: 'fridge',
  fridge: 'fridge',
  freezer: 'fridge',
  kettle: 'kettle',
  washing_machine: 'washer',
  washer: 'washer',
  television: 'tv',
  tv: 'tv',
  hifi: 'hifi',
  dishwasher: 'dishwasher',
  microwave: 'microwave',
  toaster: 'toaster',
  ac: 'ac',
  water_heater: 'waterHeater',
  rice_cooker: 'riceCooker',
  other: 'other',
};

export function deviceTipKey(catalogType: string): DeviceTipKey | null {
  return TIP_KEYS[catalogType] ?? null;
}
