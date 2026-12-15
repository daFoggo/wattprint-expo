import { render, screen } from '@testing-library/react-native';

import { DeviceIcon } from '@/components/shared/device-icon';

jest.mock('expo-symbols', () => ({ SymbolView: jest.requireActual('react-native').View }));
jest.mock('uniwind', () => ({ withUniwind: (component: unknown) => component }));

test.each(['unknown', 'unmapped', 'constructor'])(
  'falls back to a generic icon for %s',
  async (type) => {
    await render(<DeviceIcon type={type} />);
    const symbol = screen.getByTestId('device-symbol', { includeHiddenElements: true });
    expect(symbol.props.name.android).toBe('more_horiz');
    expect(
      screen.getByTestId('device-icon', { includeHiddenElements: true }).props.className,
    ).toContain('bg-grid/15');
  },
);

test('uses a Material symbol for a known device', async () => {
  await render(<DeviceIcon type="washer" size="lg" />);
  const symbol = screen.getByTestId('device-symbol', { includeHiddenElements: true });
  expect(symbol.props.name.android).toBe('local_laundry_service');
  expect(symbol.props.tintColorClassName).toBe('accent-grid');
});

test.each([
  ['always_on', 'outlet'],
  ['fridge_freezer', 'kitchen'],
  ['freezer', 'kitchen'],
  ['washing_machine', 'local_laundry_service'],
  ['washer_dryer', 'local_laundry_service'],
  ['tumble_dryer', 'dry_cleaning'],
  ['television', 'tv'],
  ['dishwasher', 'dishwasher'],
  ['kettle', 'kettle'],
  ['microwave', 'microwave'],
  ['toaster', 'toast'],
  ['hifi', 'speaker'],
  ['electric_heater', 'mode_heat'],
  ['computer', 'computer'],
  ['router', 'router'],
  ['electric_car', 'electric_car'],
  ['lights', 'lightbulb'],
  ['oven', 'oven'],
  ['other', 'device_unknown'],
  ['tier_near', 'payments'],
  ['usage_anomaly', 'monitoring'],
])('maps %s to its Material symbol', async (type, name) => {
  await render(<DeviceIcon type={type} />);
  expect(
    screen.getByTestId('device-symbol', { includeHiddenElements: true }).props.name.android,
  ).toBe(name);
});

test.each([
  ['ac', 'accent-weather-clear'],
  ['water_heater', 'accent-weather-clear'],
  ['fridge', 'accent-grid'],
  ['router', 'accent-primary-strong'],
])('colours %s by the power its kind draws', async (type, tint) => {
  await render(<DeviceIcon type={type} />);
  expect(
    screen.getByTestId('device-symbol', { includeHiddenElements: true }).props.tintColorClassName,
  ).toBe(tint);
});

test('fills the tile when state is active', async () => {
  await render(<DeviceIcon type="ac" state="active" />);
  expect(
    screen.getByTestId('device-icon', { includeHiddenElements: true }).props.className,
  ).toContain('bg-primary-strong');
  expect(
    screen.getByTestId('device-symbol', { includeHiddenElements: true }).props.tintColorClassName,
  ).toBe('accent-primary-foreground');
});
