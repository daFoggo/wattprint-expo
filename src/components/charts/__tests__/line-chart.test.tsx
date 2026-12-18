import { fireEvent, render, screen } from '@testing-library/react-native';

import { LineChart } from '@/components/charts/line-chart';

jest.mock('uniwind', () => ({
  useCSSVariable: () => ['10 155 84', '134 141 137', '150 88 0', '255 255 255'],
}));

test('renders CartesianChart with primary series, accessible summary and outside axis Text labels', async () => {
  await render(
    <LineChart
      series={[100, 150, 120]}
      xLabels={['00:00', '12:00', '23:00']}
      formatY={(value) => `${value} W`}
      accessibilityLabel="Power over 24 hours, peak 150 W"
    />,
  );

  expect(screen.getByRole('image', { name: 'Power over 24 hours, peak 150 W' })).toBeOnTheScreen();
  const chart = screen.getByTestId('cartesian-chart');
  expect(chart.props.data).toEqual([
    { x: 0, y: 100, projected: null, comparison: null, bandLow: null, bandHigh: null },
    { x: 1, y: 150, projected: null, comparison: null, bandLow: null, bandHigh: null },
    { x: 2, y: 120, projected: null, comparison: null, bandLow: null, bandHigh: null },
  ]);
  expect(chart.props.domain).toEqual({ x: [0, 2], y: [0, 150] });

  // Axis labels are rendered as RN Text outside the canvas.
  expect(screen.getByText('00:00')).toBeOnTheScreen();
  expect(screen.getByText('12:00')).toBeOnTheScreen();
  expect(screen.getByText('23:00')).toBeOnTheScreen();
  expect(screen.getByText('150 W')).toBeOnTheScreen();
  expect(screen.queryByText('0 W')).toBeNull(); // the zero floor is the baseline itself

  // Primary series renders a solid line and subtle area fill in the primary token, no dashes.
  const lines = screen.getAllByTestId('victory-line');
  expect(lines).toHaveLength(1);
  expect(lines[0].props.color).toBe('rgb(10, 155, 84)');
  expect(screen.getAllByTestId('victory-area')).toHaveLength(1);
  expect(screen.queryByTestId('skia-dash')).toBeNull();
});

test('returns null when there are no finite values across series', async () => {
  const empty = await render(<LineChart series={[]} accessibilityLabel="Empty" />);
  expect(empty.toJSON()).toBeNull();

  const nulls = await render(
    <LineChart series={[null, Number.NaN]} accessibilityLabel="All invalid" />,
  );
  expect(nulls.toJSON()).toBeNull();
});

test('renders all-zero series with a positive y-domain fallback', async () => {
  await render(<LineChart series={[0, 0, 0]} accessibilityLabel="Zero power" />);
  expect(screen.getByTestId('cartesian-chart').props.domain).toEqual({ x: [0, 2], y: [0, 1] });
});

test('renders optional comparison series in neutral token, solid or dashed', async () => {
  const { rerender } = await render(
    <LineChart
      series={[10, 20, 30]}
      comparison={{ values: [12, 18, 25] }}
      accessibilityLabel="Cycle comparison"
    />,
  );
  let lines = screen.getAllByTestId('victory-line');
  expect(lines).toHaveLength(2);
  expect(lines.map((l) => l.props.color)).toEqual(['rgb(134, 141, 137)', 'rgb(10, 155, 84)']);
  expect(screen.queryByTestId('skia-dash')).toBeNull();

  await rerender(
    <LineChart
      series={[10, 20, 30]}
      comparison={{ values: [12, 18, 25], style: 'dashed' }}
      accessibilityLabel="Cycle comparison"
    />,
  );
  lines = screen.getAllByTestId('victory-line');
  expect(lines).toHaveLength(2);
  expect(screen.getAllByTestId('skia-dash')).toHaveLength(1);
});

test('splits discontinuous band segments into separate AreaRange polygons and expands y-domain', async () => {
  await render(
    <LineChart
      series={[50, 80, 40, 20, 90, 110]}
      band={{
        tone: 'primary',
        points: [
          { low: 0, high: 80 },
          { low: 0, high: 90 },
          null,
          null,
          { low: 0, high: 120 },
          { low: 0, high: 140 },
        ],
      }}
      accessibilityLabel="Device runs"
    />,
  );

  const ranges = screen.getAllByTestId('victory-area-range');
  expect(ranges).toHaveLength(2);
  expect(ranges[0].props.color).toBe('rgb(10, 155, 84)');
  expect(ranges[0].props.upperPoints).toHaveLength(2);
  expect(ranges[1].props.upperPoints).toHaveLength(2);
  expect(screen.getByTestId('cartesian-chart').props.domain).toEqual({ x: [0, 5], y: [0, 140] });
});

test('renders forecast projected dashed line, warning reference line with outside Text label, and highlight marker', async () => {
  await render(
    <LineChart
      series={[100, 200, null, null]}
      projected={[null, 200, 320, 450]}
      band={{
        tone: 'primary',
        points: [null, { low: 200, high: 200 }, { low: 290, high: 350 }, { low: 400, high: 500 }],
      }}
      reference={{ value: 420, label: 'bậc 6', tone: 'warning' }}
      highlightIndex={1}
      xLabels={['5/11', 'Hôm nay', '5/12']}
      accessibilityLabel="Forecast 450 kWh"
    />,
  );

  expect(screen.getByTestId('cartesian-chart').props.domain).toEqual({ x: [0, 3], y: [0, 500] });
  expect(screen.getByText('bậc 6')).toBeOnTheScreen();
  expect(screen.getByText('bậc 6').props.className).toContain('text-warning-strong');
  // 3 lines: reference (warning dashed), actual (primary solid), projected (primary dashed)
  const lines = screen.getAllByTestId('victory-line');
  expect(lines).toHaveLength(3);
  expect(lines.map((l) => l.props.color)).toEqual([
    'rgb(150, 88, 0)',
    'rgb(10, 155, 84)',
    'rgb(10, 155, 84)',
  ]);
  expect(screen.getAllByTestId('skia-dash')).toHaveLength(2);
  // Highlight marker renders halo, card cutout ring, and center dot
  expect(screen.getAllByTestId('victory-scatter')).toHaveLength(3);
  expect(screen.getAllByTestId('victory-area-range')).toHaveLength(1);
});

test('omits highlight marker when highlightIndex points to a null or out-of-range slot', async () => {
  await render(
    <LineChart
      series={[100, null]}
      highlightIndex={1}
      accessibilityLabel="Missing highlight point"
    />,
  );
  expect(screen.queryByTestId('victory-scatter')).toBeNull();
});

test('marks the projected point when the highlighted slot is only on the dashed tail', async () => {
  await render(
    <LineChart
      series={[100, 200]}
      projected={[null, 200, 260]}
      highlightIndex={2}
      accessibilityLabel="Unfinished last bucket"
    />,
  );
  expect(screen.getAllByTestId('victory-scatter')).toHaveLength(3);
});

const HIDDEN = { includeHiddenElements: true };

test('renders vertical range bands with semantic tokens and right-aligned edge labels', async () => {
  await render(
    <LineChart
      series={[100, 120, 80, 90]}
      rangeBands={[
        { start: 0.7, end: 0.9, label: 'Away' },
        { start: 0.75, end: 0.85, label: 'Away' },
      ]}
      accessibilityLabel="Power with away band"
    />,
  );

  const bands = screen.getAllByTestId('chart-range-band');
  expect(bands).toHaveLength(2);
  expect(bands[0].props.className).toContain('bg-muted');
  expect(bands[0]).toHaveStyle({ left: '70%', width: '20%' });

  // Second label is suppressed because its start is within 0.25 of the first.
  const labels = screen.getAllByTestId('chart-range-band-label', HIDDEN);
  expect(labels).toHaveLength(1);
  expect(labels[0]).toHaveStyle({ right: '10%' });
  expect(screen.getByText('Away', HIDDEN)).toBeOnTheScreen();
});

describe('away label fit', () => {
  const layout = (width: number) => ({ nativeEvent: { layout: { width, height: 10 } } });

  async function renderBand(plotWidth: number, textWidth: number) {
    await render(
      <LineChart
        series={[100, 120, 80, 90]}
        rangeBands={[{ start: 0.4, end: 0.5, label: 'Away' }]}
        accessibilityLabel="Power with away band"
      />,
    );
    const label = screen.getByTestId('chart-range-band-label', HIDDEN);
    await fireEvent(label.parent!, 'layout', layout(plotWidth));
    await fireEvent(screen.getByText('Away', HIDDEN), 'layout', layout(textWidth));
    return screen.getByTestId('chart-range-band-label', HIDDEN);
  }

  test('shows the label when the band is wider than the text', async () => {
    // band = 0.1 * 300 = 30px; text 20 + 8 padding fits.
    expect(await renderBand(300, 20)).toHaveStyle({ opacity: 1 });
  });

  test('hides the label, keeping the band, when the band is narrower than the text', async () => {
    // band = 0.1 * 200 = 20px; text 20 + 8 padding does not fit.
    expect(await renderBand(200, 20)).toHaveStyle({ opacity: 0 });
    expect(screen.getByTestId('chart-range-band')).toBeOnTheScreen();
  });
});

test('omits range bands when none are provided', async () => {
  await render(<LineChart series={[100, 120]} rangeBands={[]} accessibilityLabel="No away" />);
  expect(screen.queryByTestId('chart-range-band')).toBeNull();
  expect(screen.queryByTestId('chart-range-band-label')).toBeNull();
});
