import type { Device } from '@/features/devices/schemas';

const TOP = 5;

export function buildDeviceMix(devices: Device[], view: 'today' | 'week') {
  const ranked = devices
    .map((device) => ({
      id: device.id,
      label: device.name,
      type: device.catalogType ?? device.type,
      value: view === 'today' ? device.todayKwh : (device.weekKwh ?? 0),
      confidence: device.confidence,
    }))
    .filter((slice) => slice.value > 0)
    .sort((a, b) => b.value - a.value);
  const remaining = ranked.slice(TOP);
  const slices =
    remaining.length > 1
      ? [
          ...ranked.slice(0, TOP),
          {
            id: 'rest',
            label: '',
            type: 'other',
            value: remaining.reduce((sum, slice) => sum + slice.value, 0),
            confidence: null,
          },
        ]
      : ranked;
  return { slices };
}
