import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { i18n } from '@/i18n';
import labels from '@/i18n/locales/areas/wappi.en.json';

import { WidgetView } from './widget-view';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('uniwind', () => {
  const colors: Record<string, string> = {
    '--primary-strong': '6 122 70',
    '--primary': '10 155 84',
    '--grid': '101 142 208',
    '--neutral': '134 141 137',
    '--warning': '150 88 0',
  };
  return {
    ...jest.requireActual('uniwind'),
    useCSSVariable: (names: string[]) => names.map((name) => colors[name]),
  };
});

beforeEach(async () => {
  await i18n.changeLanguage('en');
});

test('opens statistics from the backend dashboard link', async () => {
  await render(
    <GluestackUIProvider>
      <WidgetView
        widget={{
          kind: 'links',
          links: [{ key: 'statistics', href: '/dashboard/statistics' }],
        }}
      />
    </GluestackUIProvider>,
  );
  await fireEvent.press(screen.getByRole('button', { name: labels.links.statistics }));
  expect(router.push).toHaveBeenCalledWith('/stats');
});

test.each([
  ['en', '12/5', '12/9'],
  ['vi', '5/12', '9/12'],
])('shows comparison day labels in %s', async (language, first, last) => {
  await i18n.changeLanguage(language);
  await render(
    <GluestackUIProvider>
      <WidgetView
        widget={{
          kind: 'compare',
          period: 'week',
          data: [
            { key: '2026-12-05', current: 1, previous: 2 },
            { key: '2026-12-09', current: 3, previous: 4 },
          ],
        }}
      />
    </GluestackUIProvider>,
  );
  expect(screen.getByText(first)).toBeTruthy();
  expect(screen.getByText(last)).toBeTruthy();
});

test('leaves an unrecognized comparison day readable', async () => {
  await render(
    <GluestackUIProvider>
      <WidgetView
        widget={{
          kind: 'compare',
          period: 'week',
          data: [
            { key: '2026-12-05', current: 1, previous: 2 },
            { key: 'unknown', current: 3, previous: 4 },
          ],
        }}
      />
    </GluestackUIProvider>,
  );
  expect(screen.getByText('unknown')).toBeTruthy();
});

test('leaves an empty unassigned slice out of the legend', async () => {
  await render(
    <GluestackUIProvider>
      <WidgetView
        widget={{
          kind: 'devices',
          slices: [
            { id: 'a', label: 'Fan', value: 1 },
            { id: 'other-id', label: 'Other', value: 0 },
          ],
        }}
      />
    </GluestackUIProvider>,
  );
  expect(screen.getByText('Fan')).toBeTruthy();
  expect(screen.queryByText('Other')).toBeNull();
});

test('keeps unassigned energy separate when grouping the smaller devices', async () => {
  await render(
    <GluestackUIProvider>
      <WidgetView
        widget={{
          kind: 'devices',
          slices: [
            { id: 'a', label: 'Fan', value: 1 },
            { id: 'other-id', label: 'Khác', value: 12 },
            { id: 'b', label: 'Fridge', value: 10 },
            { id: 'c', label: 'Washer', value: 8 },
            { id: 'd', label: 'Air conditioner', value: 9 },
            { id: 'e', label: 'Lights', value: 2 },
            { id: 'f', label: 'Laptop', value: 3 },
            { id: 'g', label: 'Bedroom heater', value: 0 },
          ],
        }}
      />
    </GluestackUIProvider>,
  );
  expect(screen.getByText('Fridge')).toBeTruthy();
  expect(screen.getByText('Air conditioner')).toBeTruthy();
  expect(screen.getByText('Washer')).toBeTruthy();
  expect(screen.queryByText('Fan')).toBeNull();
  expect(screen.queryByText('Lights')).toBeNull();
  expect(screen.queryByText('Laptop')).toBeNull();
  expect(screen.queryByText('Bedroom heater')).toBeNull();
  expect(screen.getByText('3 other devices')).toBeTruthy();
  expect(screen.getByText('6 kWh')).toBeTruthy();
  expect(screen.getByText('Khác')).toBeTruthy();
  expect(screen.getByText('12 kWh')).toBeTruthy();
  const slices = screen
    .getByRole('image', { name: labels.reply.devices })
    .queryAll((element) => element.type === 'RNSVGCircle');
  expect(slices).toHaveLength(5);
  expect(slices.every(({ props }) => props.stroke != null)).toBe(true);
  expect(new Set(slices.map(({ props }) => props.stroke?.payload)).size).toBe(5);
  await fireEvent.press(screen.getByRole('button', { name: 'Show 3 other devices' }));
  expect(screen.getByText('Laptop')).toBeTruthy();
  expect(screen.getByText('Lights')).toBeTruthy();
  expect(screen.getByText('Fan')).toBeTruthy();
});

test('formats watch expiry as the previous Vietnam day, formats VND, hides lowercase w on daily, and passes watch id', async () => {
  jest.mocked(router.push).mockClear();
  await render(
    <GluestackUIProvider>
      <WidgetView
        widget={{
          kind: 'watch',
          id: 'watch-42',
          label: 'Bill cap',
          threshold: 500_000,
          value: 450_000,
          op: 'gt',
          unit: 'vnd',
          ends_at: '2026-12-12T17:00:00Z',
        }}
      />
    </GluestackUIProvider>,
  );
  expect(screen.getByText(/12\/12\/2026/)).toBeTruthy();
  expect(screen.queryByText(/13\/12|12\/13|00:00/)).toBeNull();
  expect(screen.getByText(/500,000/)).toBeTruthy();
  expect(screen.queryByText(/vnd/i)).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: labels.links.alerts }));
  expect(router.push).toHaveBeenCalledWith({ pathname: '/alerts', params: { watch: 'watch-42' } });
});

test('hides power threshold when daily detail receives lowercase w unit', async () => {
  await render(
    <GluestackUIProvider>
      <WidgetView
        widget={{
          kind: 'watch',
          id: 'watch-w',
          label: 'Peak load',
          threshold: 3500,
          value: 1200,
          op: 'gt',
          unit: 'w',
          ends_at: '2026-12-12T17:00:00Z',
        }}
        daily
      />
    </GluestackUIProvider>,
  );
  expect(screen.queryByText(/3,500/)).toBeNull();
});

test('interpolates plan advice parameters and shows the combined pricing note', async () => {
  await render(
    <GluestackUIProvider>
      <WidgetView
        widget={{
          kind: 'plan',
          kwh: 18.5,
          vnd: 55_000,
          actions: [
            {
              id: 'a1',
              key: 'heater_setpoint',
              device: 'Water heater',
              kwh: 18.5,
              vnd: 20_000,
              params: { degrees: 5, setpoint: 55 },
            },
          ],
        }}
      />
    </GluestackUIProvider>,
  );
  expect(screen.getByText(/Lower the setpoint by 5°C \(to 55°C\)/)).toBeTruthy();
  expect(screen.getByText(labels.widget.planNote)).toBeTruthy();
});

test('renders KPI using the latest point and formats ISO table cells in ICT', async () => {
  await render(
    <GluestackUIProvider>
      <WidgetView
        widget={{
          kind: 'chart',
          type: 'kpi',
          title: 'Latest reading',
          labels: ['Day 1', 'Day 2'],
          series: [{ label: 'Usage', unit: 'kWh', values: [4.2, 9.5] }],
          columns: [],
          rows: [],
        }}
      />
    </GluestackUIProvider>,
  );
  expect(screen.getByText('Usage 9.5 kWh')).toBeTruthy();
  expect(screen.queryByText(/4\.2/)).toBeNull();
});

test('falls back to formatted table for a multi-series donut chart', async () => {
  await render(
    <GluestackUIProvider>
      <WidgetView
        widget={{
          kind: 'chart',
          type: 'donut',
          title: 'Two periods',
          labels: ['A', 'B'],
          series: [
            { label: 'This', unit: 'kWh', values: [1, 2] },
            { label: 'Last', unit: 'kWh', values: [3, 4] },
          ],
          columns: ['Date', 'This'],
          rows: [['2026-12-05T01:30:00Z', 1.5]],
        }}
      />
    </GluestackUIProvider>,
  );
  expect(screen.getByText('08:30 12/05/2026')).toBeTruthy();
  expect(screen.queryByTestId('victory-line')).toBeNull();
});

test('shows a previously created watch as ended', async () => {
  await render(
    <GluestackUIProvider>
      <WidgetView
        widget={{
          kind: 'watch',
          id: '1',
          label: 'Daily total',
          threshold: 8,
          value: null,
          op: 'gt',
          unit: 'kWh',
          ends_at: '2026-12-05T12:00:00Z',
        }}
        ended
      />
    </GluestackUIProvider>,
  );
  expect(screen.getByText(labels.widget.ended)).toBeTruthy();
});

test('shows text-to-SQL results as a readable table when a series has gaps', async () => {
  await render(
    <GluestackUIProvider>
      <WidgetView
        widget={{
          kind: 'chart',
          type: 'line',
          title: 'Meter readings',
          labels: ['Tuesday', 'Wednesday'],
          series: [{ label: 'Energy', unit: 'kWh', values: [8, null] }],
          columns: ['Day', 'Energy'],
          rows: [
            ['Tuesday', 8],
            ['Wednesday', null],
          ],
        }}
      />
    </GluestackUIProvider>,
  );
  expect(screen.getByText('Wednesday')).toBeTruthy();
  expect(screen.getByText('8')).toBeTruthy();
  expect(screen.queryByTestId('victory-line')).toBeNull();
});

test('shows the table for an empty text-to-SQL bar series', async () => {
  await render(
    <GluestackUIProvider>
      <WidgetView
        widget={{
          kind: 'chart',
          type: 'bar',
          title: 'Meter readings',
          labels: [],
          series: [{ label: 'Energy', unit: 'kWh', values: [] }],
          columns: ['Day', 'Energy'],
          rows: [['Tuesday', 8]],
        }}
      />
    </GluestackUIProvider>,
  );
  expect(screen.getByText('Tuesday')).toBeTruthy();
  expect(screen.getByText('8')).toBeTruthy();
});

test('shows a table when a text-to-SQL donut would reuse a slice color', async () => {
  const categories = ['Solar', 'Wind', 'Hydro', 'Coal', 'Gas', 'Biomass'];
  await render(
    <GluestackUIProvider>
      <WidgetView
        widget={{
          kind: 'chart',
          type: 'donut',
          title: 'Energy sources',
          labels: categories,
          series: [{ label: 'Energy', unit: 'kWh', values: [1, 2, 3, 4, 5, 6] }],
          columns: ['Source', 'Energy'],
          rows: categories.map((category, index) => [category, index + 1]),
        }}
      />
    </GluestackUIProvider>,
  );
  expect(screen.getByText('Source')).toBeTruthy();
  expect(screen.getByText('Biomass')).toBeTruthy();
  expect(screen.queryByRole('image', { name: 'Energy sources' })).toBeNull();
});
