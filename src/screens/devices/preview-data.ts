import type { TFunction } from 'i18next';

import type { Device } from '@/features/devices/schemas';

// Plausible Vietnamese household totals: ~9 kWh/day (270 kWh/cycle) at ~2,650 VND/kWh (~715k VND).
export const SAMPLE_DEVICE_RATE = 2_650;
export const SAMPLE_DEVICES_TOTAL_KWH = 270;

export function sampleDevices(t: TFunction): Device[] {
  return [
    {
      id: 'sample-ac',
      name: t('devices.sample.ac'),
      type: 'ac',
      catalogType: 'ac',
      room: t('devices.sample.roomBedroom'),
      on: true,
      watts: 780,
      todayKwh: 3.6,
      periodKwh: 110,
      confidence: 'high',
    },
    {
      id: 'sample-water-heater',
      name: t('devices.sample.waterHeater'),
      type: 'water_heater',
      catalogType: 'water_heater',
      room: t('devices.sample.roomBathroom'),
      on: false,
      watts: 0,
      todayKwh: 1.8,
      periodKwh: 55,
      confidence: 'high',
    },
    {
      id: 'sample-fridge',
      name: t('devices.sample.fridge'),
      type: 'fridge',
      catalogType: 'fridge_freezer',
      room: t('devices.sample.roomKitchen'),
      on: false,
      watts: 0,
      todayKwh: 1.4,
      periodKwh: 42,
      confidence: 'high',
    },
    {
      id: 'sample-washer',
      name: t('devices.sample.washer'),
      type: 'washer',
      catalogType: 'washing_machine',
      room: t('devices.sample.roomBathroom'),
      on: false,
      watts: 0,
      todayKwh: 0.9,
      periodKwh: 27,
      confidence: 'medium',
    },
  ];
}
