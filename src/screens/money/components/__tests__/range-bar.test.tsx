import { render, screen } from '@testing-library/react-native';

import { RangeBar } from '@/screens/money/components/range-bar';

test('renders labels, accessible summary, and positions the expected marker', async () => {
  await render(
    <RangeBar
      low={1_120_000}
      expected={1_225_000}
      high={1_330_000}
      lowLabel="1,12tr đ"
      midLabel="8/10 khả năng"
      highLabel="1,33tr đ"
      accessibilityLabel="Khoảng 1,12tr đ đến 1,33tr đ"
    />,
  );

  expect(screen.getByRole('image', { name: 'Khoảng 1,12tr đ đến 1,33tr đ' })).toBeOnTheScreen();
  expect(screen.getByText('1,12tr đ')).toBeOnTheScreen();
  expect(screen.getByText('8/10 khả năng')).toBeOnTheScreen();
  expect(screen.getByText('1,33tr đ')).toBeOnTheScreen();
  expect(screen.getByTestId('range-bar-marker')).toHaveStyle({ left: '50%' });
});

test('clamps the marker to 0%–100% and centres when the band is a point', async () => {
  const { rerender } = await render(
    <RangeBar
      low={100}
      expected={50}
      high={200}
      lowLabel="100"
      midLabel="mid"
      highLabel="200"
      accessibilityLabel="low"
    />,
  );
  expect(screen.getByTestId('range-bar-marker')).toHaveStyle({ left: '0%' });

  await rerender(
    <RangeBar
      low={100}
      expected={250}
      high={200}
      lowLabel="100"
      midLabel="mid"
      highLabel="200"
      accessibilityLabel="high"
    />,
  );
  expect(screen.getByTestId('range-bar-marker')).toHaveStyle({ left: '100%' });

  await rerender(
    <RangeBar
      low={150}
      expected={150}
      high={150}
      lowLabel="150"
      midLabel="mid"
      highLabel="150"
      accessibilityLabel="point"
    />,
  );
  expect(screen.getByTestId('range-bar-marker')).toHaveStyle({ left: '50%' });
});
