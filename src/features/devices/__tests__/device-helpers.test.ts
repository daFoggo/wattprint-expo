import { ApiError } from '@/lib/errors';
import {
  annualDeviceCost,
  deviceShare,
  deviceTipKey,
  filterDevices,
  isDeviceNotFound,
  isUnmatchedDevice,
  sortDevicesForList,
} from '@/features/devices/device-helpers';
import type { Device } from '@/features/devices/schemas';

const makeDevice = (overrides: Partial<Device>): Device => ({
  id: 'd1',
  name: 'Bedroom AC',
  type: 'ac',
  catalogType: 'ac',
  room: 'Bedroom',
  on: true,
  watts: 820,
  todayKwh: 3.2,
  periodKwh: 100,
  confidence: 'high',
  ...overrides,
});

describe('isUnmatchedDevice and sortDevicesForList', () => {
  test('treats backend catalogType "other" as unmatched, not unknown appliance icons like kettle', () => {
    expect(isUnmatchedDevice(makeDevice({ type: 'unknown', catalogType: 'other' }))).toBe(true);
    expect(isUnmatchedDevice(makeDevice({ type: 'unknown', catalogType: 'kettle' }))).toBe(false);
    expect(isUnmatchedDevice(makeDevice({ type: 'unknown', catalogType: undefined }))).toBe(true);
  });

  test('sorts every device by calendar-month consumption', () => {
    const other = makeDevice({
      id: 'other',
      name: 'Chưa rõ',
      type: 'unknown',
      catalogType: 'other',
      periodKwh: 500,
    });
    const small = makeDevice({
      id: 'small',
      name: 'TV',
      type: 'tv',
      catalogType: 'television',
      periodKwh: 12,
    });
    const large = makeDevice({
      id: 'large',
      name: 'AC',
      type: 'ac',
      catalogType: 'ac',
      periodKwh: 140,
    });
    const kettle = makeDevice({
      id: 'kettle',
      name: 'Kettle',
      type: 'unknown',
      catalogType: 'kettle',
      periodKwh: 40,
    });

    expect(sortDevicesForList([other, small, large, kettle]).map((d) => d.id)).toEqual([
      'large',
      'kettle',
      'small',
      'other',
    ]);
  });
});

describe('filterDevices', () => {
  const list = [
    makeDevice({ id: '1', name: 'Điều hòa phòng ngủ', room: 'Phòng ngủ' }),
    makeDevice({ id: '2', name: 'Tủ lạnh', room: 'Bếp' }),
    makeDevice({ id: '3', name: 'Chưa rõ', room: null, type: 'unknown', catalogType: 'other' }),
  ];

  test('returns all devices when query is blank', () => {
    expect(filterDevices(list, '   ')).toHaveLength(3);
  });

  test('matches name or room case-insensitively', () => {
    expect(filterDevices(list, 'tủ lạnh').map((d) => d.id)).toEqual(['2']);
    expect(filterDevices(list, 'bếp').map((d) => d.id)).toEqual(['2']);
    expect(filterDevices(list, 'PHÒNG NGỦ').map((d) => d.id)).toEqual(['1']);
    expect(filterDevices(list, 'máy rửa bát')).toEqual([]);
  });
});

describe('deviceShare', () => {
  test('computes bounded 0..1 share and guards zero total', () => {
    expect(deviceShare(makeDevice({ periodKwh: 41 }), 100)).toBeCloseTo(0.41);
    expect(deviceShare(makeDevice({ periodKwh: 10 }), 0)).toBe(0);
  });
});

describe('isDeviceNotFound', () => {
  test('matches 404 device_not_found and 422 invalid uuid, not home_not_found or 500', () => {
    expect(isDeviceNotFound(new ApiError(404, 'not found', { code: 'device_not_found' }))).toBe(
      true,
    );
    expect(isDeviceNotFound(new ApiError(404, 'not found', null))).toBe(true);
    expect(isDeviceNotFound(new ApiError(422, 'invalid uuid', null))).toBe(true);
    expect(isDeviceNotFound(new ApiError(404, 'no home', { code: 'home_not_found' }))).toBe(false);
    expect(isDeviceNotFound(new ApiError(500, 'boom', null))).toBe(false);
    expect(isDeviceNotFound(new Error('network'))).toBe(false);
  });
});

describe('deviceTipKey', () => {
  test('maps catalog codes to translation tip keys and returns null for unknown codes', () => {
    expect(deviceTipKey('ac')).toBe('ac');
    expect(deviceTipKey('fridge_freezer')).toBe('fridge');
    expect(deviceTipKey('washing_machine')).toBe('washer');
    expect(deviceTipKey('television')).toBe('tv');
    expect(deviceTipKey('water_heater')).toBe('waterHeater');
    expect(deviceTipKey('rice_cooker')).toBe('riceCooker');
    expect(deviceTipKey('always_on')).toBe('alwaysOn');
    expect(deviceTipKey('other')).toBe('other');
    expect(deviceTipKey('dehumidifier')).toBeNull();
  });
});

test('annualizes the current month using fractional Vietnam days', () => {
  expect(annualDeviceCost(15, 2700, Date.parse('2026-12-02T05:00:00Z'))).toBe(9_855_000);
  expect(annualDeviceCost(0, 2700, Date.parse('2026-11-30T17:00:00Z'))).toBe(0);
});
