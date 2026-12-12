import { devices } from '@/features/devices/fixtures';

import { buildDeviceMix } from './device-mix-data';

test.each([
  [19, 'high'],
  [20, 'medium'],
  [39, 'medium'],
  [40, 'low'],
])('unmatched share of %i%% gives %s confidence', (other, confidence) => {
  const mix = buildDeviceMix(
    [
      { ...devices[0]!, catalogType: 'other', todayKwh: other },
      { ...devices[1]!, catalogType: 'kettle', todayKwh: 100 - other },
    ],
    'today',
  );
  expect(mix.confidence).toBe(confidence);
  expect(mix.unmatched).toBe(other / 100);
});

test('a positive sixth entry keeps its name beside the top five', () => {
  const six = devices
    .slice(0, 6)
    .map((device, index) => ({ ...device, todayKwh: (6 - index) / 100 }));
  const { slices } = buildDeviceMix(six, 'today');
  expect(slices).toHaveLength(6);
  expect(slices.at(-1)?.id).toBe(six.at(-1)?.id);
});
