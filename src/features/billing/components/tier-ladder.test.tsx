import { render, screen } from '@testing-library/react-native';

import { TierLadder } from './tier-ladder';

jest.mock('uniwind', () => ({ useCSSVariable: () => ['green', 'gray', 'black', 'white'] }));

const tiers = [
  { fromKwh: 0, toKwh: 50, price: 1984 },
  { fromKwh: 50, toKwh: 100, price: 2050 },
  { fromKwh: 100, toKwh: 200, price: 2380 },
  { fromKwh: 200, toKwh: 300, price: 2998 },
  { fromKwh: 300, toKwh: 400, price: 3350 },
  { fromKwh: 400, toKwh: null, price: 3460 },
];

test.each([
  [392, 5],
  [438, 6],
])('places a %s kWh forecast marker in tier %s', async (forecastKwh, forecastTier) => {
  await render(
    <TierLadder
      tiers={tiers}
      usedKwh={312}
      forecastKwh={forecastKwh}
      todayLabel="Hôm nay"
      endLabel="Cuối kỳ"
      accessibilityLabel="Dự kiến 1,3tr đ"
    />,
  );

  expect(screen.getByRole('image', { name: 'Dự kiến 1,3tr đ' })).toBeOnTheScreen();
  expect(screen.getAllByTestId(/^tier-number-/)).toHaveLength(6);
  expect(screen.getByTestId('tier-forecast-label').children[0]).toHaveProp('content', 'Cuối kỳ');
  expect(screen.getByTestId(`tier-forecast-${forecastTier}`)).toBeOnTheScreen();
});
