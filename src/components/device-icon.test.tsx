import { render, screen } from '@testing-library/react-native';

import { DeviceIcon } from './device-icon';

jest.mock('expo-symbols', () => ({ SymbolView: jest.requireActual('react-native').View }));
jest.mock('uniwind', () => ({ withUniwind: (component: unknown) => component }));

test.each(['unknown', 'unmapped', 'constructor'])('uses a neutral icon for %s', async (type) => {
  await render(<DeviceIcon type={type} />);
  const symbol = screen.getByTestId('device-symbol', { includeHiddenElements: true });
  expect(symbol.props.name.android).toBe('more_horiz');
  expect(
    screen.getByTestId('device-icon', { includeHiddenElements: true }).props.className,
  ).toContain('bg-neutral');
});

test('uses a Material symbol with the grid tint for a known device', async () => {
  await render(<DeviceIcon type="washer" size="lg" />);
  const symbol = screen.getByTestId('device-symbol', { includeHiddenElements: true });
  expect(symbol.props.name.android).toBe('local_laundry_service');
  expect(symbol.props.tintColorClassName).toBe('accent-grid');
});
