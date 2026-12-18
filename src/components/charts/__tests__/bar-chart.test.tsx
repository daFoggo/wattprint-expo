import { render, screen } from '@testing-library/react-native';

import { BarChart } from '@/components/charts/bar-chart';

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

test('omits the reference line when target is not passed', async () => {
  await render(
    <BarChart
      accessibilityLabel="Daily usage"
      bars={[
        { key: 'mon', value: 8 },
        { key: 'tue', value: 12 },
      ]}
    />,
  );
  expect(screen.queryByTestId('bar-chart-target')).toBeNull();
});

test('draws a dashed reference line and highlights bars over target with warning', async () => {
  await render(
    <BarChart
      accessibilityLabel="Daily usage"
      target={10}
      bars={[
        { key: 'under', value: 8 },
        { key: 'equal', value: 10 },
        { key: 'over', value: 12 },
        { key: 'current-over', value: 16, current: true },
      ]}
    />,
  );
  expect(screen.getByTestId('bar-chart-target')).toHaveStyle({ bottom: '62.5%' });
  expect(screen.getByTestId('bar-under').props.className).toContain('bg-muted');
  expect(screen.getByTestId('bar-equal').props.className).toContain('bg-muted');
  expect(screen.getByTestId('bar-over').props.className).toContain('bg-warning');
  expect(screen.getByTestId('bar-current-over').props.className).toContain('bg-primary-strong');
});

test('scales bars against target when target is above the tallest bar', async () => {
  await render(
    <BarChart
      accessibilityLabel="Plan progress"
      target={20}
      bars={[{ key: 'day-1', value: 10 }]}
    />,
  );
  expect(screen.getByTestId('bar-day-1')).toHaveStyle({ height: '50%' });
  expect(screen.getByTestId('bar-chart-target')).toHaveStyle({ bottom: '100%' });
});

test('ignores non-positive or non-finite target values', async () => {
  await render(
    <BarChart accessibilityLabel="Daily usage" target={0} bars={[{ key: 'mon', value: 10 }]} />,
  );
  expect(screen.queryByTestId('bar-chart-target')).toBeNull();
});

test('gives date labels the full axis width on a dense chart', async () => {
  await render(
    <BarChart
      accessibilityLabel="Daily usage"
      bars={Array.from({ length: 30 }, (_, index) => ({
        key: String(index),
        value: 10,
        label: index === 0 ? '1/11' : index === 29 ? '30/11' : '',
      }))}
    />,
  );
  expect(screen.getByText('1/11')).toHaveProp('numberOfLines', 1);
  expect(screen.getByText('1/11').props.className).toContain('text-left');
  expect(screen.getByText('30/11').props.className).toContain('text-right');
});

test('renders shaded range bands and labels behind bars', async () => {
  await render(
    <BarChart
      accessibilityLabel="Daily usage"
      bars={[
        { key: 'd1', value: 10 },
        { key: 'd2', value: 4 },
        { key: 'd3', value: 12 },
      ]}
      rangeBands={[{ start: 0.2, end: 0.6, label: 'Vắng nhà' }]}
    />,
  );

  const bands = screen.getAllByTestId('chart-range-band');
  expect(bands).toHaveLength(1);
  expect(bands[0].props.className).toContain('bg-muted');
  expect(bands[0]).toHaveStyle({ left: '20%', width: '40%' });
  expect(screen.getByText('Vắng nhà', { includeHiddenElements: true })).toBeOnTheScreen();
});
