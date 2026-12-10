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
