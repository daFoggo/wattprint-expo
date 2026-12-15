import type { Device } from '@/features/devices/schemas';

import { treemapRects } from './share-geometry';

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

// Smaller than this a device joins the rest.
const MIN_SHARE = 0.06;
// The area a tile is laid out with at least, so its labels fit; the figures stay the true ones.
const MIN_AREA = 0.1;

export function buildDeviceMixTiles(devices: Device[]) {
  const today = buildDeviceMix(devices, 'today');
  // Early in the day nothing has run yet: show the week instead of an empty box.
  const week = today.slices.length ? null : buildDeviceMix(devices, 'week');
  const { slices } = week ?? today;

  if (!slices.length) return { tiles: [], total: 0, week: false };
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  const named = slices.filter((slice) => slice.id !== 'rest');
  const large = named.filter((slice) => slice.value / total >= MIN_SHARE);
  // With many small devices none reaches the bar: name the biggest rather than one "rest" tile.
  const big = large.length ? large : named.slice(0, 3);
  const rest = total - big.reduce((sum, slice) => sum + slice.value, 0);
  const tiles = [
    ...big.map(({ id, label, value }) => ({ id, name: label, value })),
    ...(rest / total >= 0.005 ? [{ id: 'rest', name: '', value: rest }] : []),
  ].sort((a, b) => b.value - a.value);
  const rects = treemapRects(
    tiles.map((tile) => Math.max(tile.value, total * MIN_AREA)),
    1.5,
  );

  return {
    total,
    week: week !== null,
    tiles: tiles.map((tile, index) => ({ ...tile, rect: rects[index] })),
  };
}
