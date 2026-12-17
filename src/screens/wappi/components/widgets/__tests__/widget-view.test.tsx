import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { i18n } from '@/i18n';
import labels from '@/i18n/locales/areas/wappi.en.json';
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
          endsAt: '2026-12-12T17:00:00Z',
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
          endsAt: '2026-12-12T17:00:00Z',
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
          endsAt: '2026-12-05T12:00:00Z',
        }}
        ended
      />
    </GluestackUIProvider>,
  );
  expect(screen.getByText(labels.widget.ended)).toBeTruthy();
});

describe('plan_progress', () => {
  const base = {
    kind: 'plan_progress' as const,
    id: '0198a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b',
    end_on: '2026-12-31',
    days_measured: 3,
    days_left: 13,
    saved_kwh: 1.2,
    saved_vnd: 4200,
    band_kwh: 0.4,
    verdict: 'saving',
    target_kwh: 5.6,
    target_vnd: 20975,
  };
  const show = (patch: Partial<typeof base> | Record<string, unknown> = {}) =>
    render(
      <GluestackUIProvider>
        <WidgetView widget={{ ...base, ...patch } as never} />
      </GluestackUIProvider>,
    );

  test('shows the verdict badge, the figures and a link to the plan record', async () => {
    await show();
    expect(screen.getByText(labels.widget.planProgress.verdict.saving)).toBeTruthy();
    expect(screen.getByText('3 days measured, 13 left')).toBeTruthy();
    expect(screen.getByText('1.2 kWh')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: labels.widget.planProgress.open }));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/plan/[id]',
      params: { id: base.id },
    });
  });

  test('a verdict word this client lacks shows no badge, and null money is left out', async () => {
    await show({ verdict: 'from-the-future', saved_vnd: null, band_kwh: null });
    expect(screen.queryByText(labels.widget.planProgress.verdict.saving)).toBeNull();
    expect(screen.queryByText(labels.widget.planProgress.verdict.more)).toBeNull();
    expect(screen.queryByText(labels.widget.planProgress.money)).toBeNull();
    expect(screen.getByText(labels.widget.planProgress.saved)).toBeTruthy();
  });

  test('without a readable plan id there is no link', async () => {
    await show({ id: 'not-an-id' });
    expect(screen.queryByRole('button', { name: labels.widget.planProgress.open })).toBeNull();
  });
});
