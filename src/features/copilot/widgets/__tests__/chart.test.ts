import {
  axisLabels,
  chartView,
  formatWatchUntil,
  tableCell,
} from '@/features/copilot/widgets/chart';

test('routes multi-series donut to table and single-series bar to combo with average', () => {
  expect(
    chartView({
      kind: 'chart',
      type: 'donut',
      title: 'Split',
      labels: ['A', 'B'],
      series: [
        { label: 'One', unit: 'kWh', values: [1, 2] },
        { label: 'Two', unit: 'kWh', values: [3, 4] },
      ],
      columns: ['Name', 'One', 'Two'],
      rows: [],
    }),
  ).toEqual({ view: 'table' });

  expect(
    chartView({
      kind: 'chart',
      type: 'bar',
      title: 'Daily',
      labels: ['Mon', 'Tue'],
      series: [{ label: 'Usage', unit: 'kWh', values: [4, 8] }],
      columns: ['Day', 'Usage'],
      rows: [],
    }),
  ).toEqual({
    view: 'combo',
    series: [{ id: '0', label: 'Usage', values: [4, 8] }],
    average: [6, 6],
    unit: 'kWh',
  });
});

test('formats ISO axis labels and table cells in Vietnam time', () => {
  expect(axisLabels(['2026-12-05T00:00:00+07:00', '2026-12-06T00:00:00+07:00'], 'vi')).toEqual([
    '5/12',
    '6/12',
  ]);
  expect(axisLabels(['2026-12-05T01:00:00Z', '2026-12-05T02:00:00Z'], 'vi')).toEqual([
    '08:00',
    '09:00',
  ]);
  expect(axisLabels(['2026-12-05T16:00:00Z', '2026-12-05T18:00:00Z'], 'vi')).toEqual([
    '23:00 5/12',
    '01:00 6/12',
  ]);
  // 17:00Z is midnight in Vietnam: a day label, not "00:00 6/12".
  expect(axisLabels(['2026-12-05T17:00:00Z', '2026-12-06T17:00:00Z'], 'vi')).toEqual([
    '6/12',
    '7/12',
  ]);
  expect(tableCell('2026-12-05T17:00:00Z', 'vi')).toBe('06/12/2026');
  expect(tableCell('2026-12-05', 'vi')).toBe('05/12/2026');
  expect(tableCell('2026-12-05T01:30:00Z', 'vi')).toBe('08:30 05/12/2026');
  expect(tableCell(null, 'vi')).toBe('');
});

test('treats midnight ICT watch expiry as the end of the previous day', () => {
  // 2026-12-12T17:00:00Z is 2026-12-13T00:00:00+07:00 (exclusive upper bound for Dec 12).
  expect(formatWatchUntil('2026-12-12T17:00:00Z', 'vi')).toBe('12/12/2026');
  expect(formatWatchUntil('2026-12-12T17:00:00Z', 'en')).toBe('12/12/2026');
});
