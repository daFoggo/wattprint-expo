import { render, screen } from '@testing-library/react-native';

import { BarChart } from './bar-chart';

test('renders relative bar heights and a dashed outline for the projection', async () => {
  await render(
    <BarChart
      accessibilityLabel="Bill history"
      bars={[
        { key: 'nov', value: 100, label: '11' },
        { key: 'dec', value: 200, label: '12', projected: true, current: true },
      ]}
    />,
  );
  expect(screen.getByRole('image', { name: 'Bill history' })).toBeOnTheScreen();
  expect(screen.getByTestId('bar-nov')).toHaveStyle({ height: '50%' });
  expect(screen.getByTestId('bar-dec').props.className).toContain('border-dashed');
});

test('renders no chart when all values are zero', async () => {
  const result = await render(
    <BarChart accessibilityLabel="Bill history" bars={[{ key: 'nov', value: 0 }]} />,
  );
  expect(result.toJSON()).toBeNull();
});

test('fills the already spent part of a projected bar', async () => {
  await render(
    <BarChart
      accessibilityLabel="Bill history"
      bars={[{ key: 'dec', value: 200, used: 150, projected: true }]}
    />,
  );
  expect(screen.getByTestId('used-dec')).toHaveStyle({ height: '75%' });
});
