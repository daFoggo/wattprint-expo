import { render, screen } from '@testing-library/react-native';

import type { Device } from '@/features/devices/schemas';
import { DeviceMix } from '@/screens/now/components/device-mix';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const device = (n: number): Device => ({
  id: `d${n}`,
  name: `Device ${n}`,
  type: 'fridge',
  catalogType: 'fridge',
  room: null,
  on: null,
  watts: null,
  todayKwh: 1,
  periodKwh: 1,
  confidence: 'high',
});

test('names the three biggest when no device is big enough for a tile', async () => {
  await render(<DeviceMix devices={Array.from({ length: 20 }, (_, n) => device(n))} />);
  expect(screen.getAllByRole('button')).toHaveLength(3);
});
