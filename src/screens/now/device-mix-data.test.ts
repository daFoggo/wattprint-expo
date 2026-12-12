import { devices } from '@/features/devices/fixtures';

import { buildDeviceMix } from './device-mix-data';

test('a positive sixth entry keeps its name beside the top five', () => {
  const six = devices
    .slice(0, 6)
    .map((device, index) => ({ ...device, todayKwh: (6 - index) / 100 }));
  const { slices } = buildDeviceMix(six, 'today');
  expect(slices).toHaveLength(6);
  expect(slices.at(-1)?.id).toBe(six.at(-1)?.id);
});
