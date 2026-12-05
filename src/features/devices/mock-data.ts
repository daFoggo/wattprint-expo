import { z } from 'zod';

import { MOCK_NOW } from '@/lib/mock';

import { deviceDetailSchema, deviceSchema, type Device } from './schemas';

export const devices = z.array(deviceSchema).parse([
  {
    id: 'bedroom-ac',
    name: 'Điều hòa phòng ngủ',
    type: 'ac',
    room: 'Phòng ngủ',
    on: true,
    watts: 1120,
    todayKwh: 5.5,
    periodKwh: 117.8,
    confidence: 'high',
  },
  {
    id: 'water-heater',
    name: 'Bình nóng lạnh',
    type: 'water_heater',
    room: 'Phòng tắm',
    on: false,
    watts: 0,
    todayKwh: 2.4,
    periodKwh: 54.1,
    confidence: 'low',
  },
  {
    id: 'fridge',
    name: 'Tủ lạnh',
    type: 'fridge',
    room: 'Bếp',
    on: true,
    watts: 95,
    todayKwh: 1.8,
    periodKwh: 38.2,
    confidence: 'high',
  },
  {
    id: 'unknown',
    name: 'Chưa nhận ra',
    type: 'unknown',
    room: null,
    on: null,
    watts: null,
    todayKwh: 1.6,
    periodKwh: 35.9,
    confidence: 'medium',
  },
  {
    id: 'living-room-ac',
    name: 'Điều hòa phòng khách',
    type: 'ac',
    room: 'Phòng khách',
    on: false,
    watts: 0,
    todayKwh: 1.3,
    periodKwh: 31.1,
    confidence: 'high',
  },
  {
    id: 'washer',
    name: 'Máy giặt',
    type: 'washer',
    room: 'Ban công',
    on: false,
    watts: 0,
    todayKwh: 0.8,
    periodKwh: 14.1,
    confidence: 'high',
  },
  {
    id: 'rice-cooker',
    name: 'Nồi cơm điện',
    type: 'rice_cooker',
    room: 'Bếp',
    on: false,
    watts: 0,
    todayKwh: 0.6,
    periodKwh: 11.9,
    confidence: 'high',
  },
  {
    id: 'tv',
    name: 'Ti vi',
    type: 'tv',
    room: 'Phòng khách',
    on: true,
    watts: 85,
    todayKwh: 0.4,
    periodKwh: 8.9,
    confidence: 'high',
  },
]);

export function withoutLivePower<T extends Device>(device: T): T {
  return { ...device, on: null, watts: null };
}

export const dailyDevices = devices.map(withoutLivePower);

const hourMs = 3_600_000;
const dayMs = hourMs * 24;
const dayWeights = [8, 10, 11, 9, 12, 13, 7, 10, 11, 12, 10, 9, 8, 10, 7, 13, 11, 8, 10, 11];
const totalWeight = dayWeights.reduce((sum, weight) => sum + weight, 0);

const typicalWatts = {
  ac: 1100,
  water_heater: 1200,
  fridge: 95,
  washer: 420,
  rice_cooker: 600,
  tv: 85,
  unknown: 0,
};

function dayReading(device: Device, index: number) {
  const date = new Date(Date.UTC(2026, 10, 15) + index * dayMs).toISOString().slice(0, 10);
  const weight = dayWeights[index] ?? 0;
  const kwh =
    index === dayWeights.length
      ? device.todayKwh
      : ((device.periodKwh - device.todayKwh) * weight) / totalWeight;
  return { date, kwh };
}

const now = MOCK_NOW.getTime();

export const deviceDetails = devices.map((device) => {
  const watts = typicalWatts[device.type];
  const runHoursAgo = device.on ? [14, 8, 0] : [17, 6];
  const cycles =
    device.type === 'unknown'
      ? []
      : runHoursAgo.map((hoursAgo) => ({
          start: new Date(now - (hoursAgo + 1) * hourMs).toISOString(),
          end: new Date(now - hoursAgo * hourMs).toISOString(),
          wh: watts,
        }));

  return deviceDetailSchema.parse({
    ...device,
    dailyKwh: Array.from({ length: 30 }, (_, index) => dayReading(device, index)),
    power24h:
      device.type === 'unknown'
        ? []
        : Array.from({ length: 24 }, (_, index) => {
            const hoursAgo = 23 - index;
            return {
              at: new Date(now - hoursAgo * hourMs).toISOString(),
              watts: hoursAgo === 0 ? device.watts : runHoursAgo.includes(hoursAgo) ? watts : 0,
            };
          }),
    cycles,
  });
});

export const dailyDeviceDetails = deviceDetails.map((device) => ({
  ...withoutLivePower(device),
  power24h: [],
  cycles: [],
}));
