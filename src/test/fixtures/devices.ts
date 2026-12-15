// Test fixtures: eight parsed devices of a sample home.
import { z } from 'zod';

import { deviceSchema, type Device } from '@/features/devices/schemas';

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

function withoutLivePower<T extends Device>(device: T): T {
  return { ...device, on: null, watts: null };
}

export const dailyDevices = devices.map(withoutLivePower);
