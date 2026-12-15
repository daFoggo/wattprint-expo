import { devices } from '@/features/devices/fixtures';
import { buildDeviceMix, buildDeviceMixTiles } from '@/screens/now/device-mix-data';

test('a positive sixth entry keeps its name beside the top five', () => {
  const six = devices
    .slice(0, 6)
    .map((device, index) => ({ ...device, todayKwh: (6 - index) / 100 }));
  const { slices } = buildDeviceMix(six, 'today');
  expect(slices).toHaveLength(6);
  expect(slices.at(-1)?.id).toBe(six.at(-1)?.id);
});

test('tiles join the small devices into one rest tile and fall back to the week', () => {
  const device = (id: string, todayKwh: number, weekKwh = 0) => ({
    ...devices[0]!,
    id,
    name: id,
    todayKwh,
    weekKwh,
  });
  const mix = buildDeviceMixTiles([device('big', 9), device('a', 0.5), device('b', 0.5)]);
  expect(mix.tiles.map(({ id, value }) => [id, value])).toEqual([
    ['big', 9],
    ['rest', 1],
  ]);
  expect(mix).toMatchObject({ total: 10, week: false });
  expect(buildDeviceMixTiles([device('idle', 0, 3)])).toMatchObject({ total: 3, week: true });
  expect(buildDeviceMixTiles([])).toEqual({ tiles: [], total: 0, week: false });
});
