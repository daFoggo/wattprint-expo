import { render, screen } from '@testing-library/react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { i18n } from '@/i18n';
import { WidgetView } from '@/screens/wappi/components/widgets/widget-view';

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
