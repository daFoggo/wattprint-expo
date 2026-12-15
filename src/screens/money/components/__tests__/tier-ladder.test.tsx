import { render, screen } from '@testing-library/react-native';

import { TierLadder } from '@/screens/money/components/tier-ladder';

jest.mock('uniwind', () => ({ useCSSVariable: () => ['green', 'gray', 'black', 'white'] }));

const tiers = [
  { fromKwh: 0, toKwh: 50, price: 1984 },
  { fromKwh: 50, toKwh: 100, price: 2050 },
  { fromKwh: 100, toKwh: 200, price: 2380 },
  { fromKwh: 200, toKwh: 300, price: 2998 },
  { fromKwh: 300, toKwh: 400, price: 3350 },
  { fromKwh: 400, toKwh: null, price: 3460 },
].map((tier, i) => ({ ...tier, index: i + 1 }));

test.each([
  [392, 5],
  [400, 5],
  [438, 6],
])('places a %s kWh forecast marker in tier %s', async (forecastKwh, forecastTier) => {
  await render(
    <TierLadder
      tiers={tiers}
      usedKwh={312}
      usedTier={5}
      forecastTier={forecastTier}
      forecastKwh={forecastKwh}
      todayLabel="Hôm nay"
      endLabel="Cuối kỳ"
      accessibilityLabel="Dự kiến 1,3tr đ"
    />,
  );

  expect(screen.getByRole('image', { name: 'Dự kiến 1,3tr đ' })).toBeOnTheScreen();
  expect(screen.getAllByTestId(/^tier-number-/)).toHaveLength(forecastTier);
  expect(screen.getByTestId('tier-forecast-label').children[0]).toHaveProp('content', 'Cuối kỳ');
  expect(screen.getByTestId(`tier-forecast-${forecastTier}`)).toBeOnTheScreen();
});

test('separates measured and forecast marks above the former top-tier ceiling', async () => {
  await render(
    <TierLadder
      tiers={tiers}
      usedKwh={600}
      forecastKwh={900}
      usedTier={6}
      forecastTier={6}
      todayLabel="Today"
      endLabel="Cycle end"
      accessibilityLabel="Usage by tier"
    />,
  );
  expect(screen.getByTestId('tier-today-6').props.cx).toBeLessThan(
    screen.getByTestId('tier-forecast-6').props.cx,
  );
});
