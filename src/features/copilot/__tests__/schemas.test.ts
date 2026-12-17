import { WidgetSchema } from '@/features/copilot/schemas';

test('reads the backend watch widget shape', () => {
  const raw = {
    kind: 'watch',
    id: 'w1',
    label: 'Fridge',
    op: 'gt',
    threshold: 2,
    unit: 'kwh',
    value: null,
    ends_at: '2026-12-15T00:00:00+07:00',
  };
  const { ends_at, ...rest } = raw;
  expect(WidgetSchema.parse(raw)).toEqual({ ...rest, endsAt: ends_at });
});

test('keeps a links widget with the alerts key', () => {
  const widget = WidgetSchema.parse({
    kind: 'links',
    links: [{ key: 'alerts', href: '/dashboard/alerts' }],
  });
  expect(widget).toEqual({ kind: 'links', links: [{ key: 'alerts', href: '/dashboard/alerts' }] });
});

const progress = {
  kind: 'plan_progress',
  id: 'p1',
  end_on: '2026-12-31',
  days_measured: 3,
  days_left: 13,
  saved_kwh: 1.2,
  saved_vnd: null,
  band_kwh: null,
  verdict: 'a-word-from-the-future',
  target_kwh: 5.6,
  target_vnd: 20975,
  added_later: true,
};

test('reads a plan_progress widget with null money and band, and keeps an unknown verdict word', () => {
  expect(WidgetSchema.parse(progress)).toMatchObject({
    kind: 'plan_progress',
    saved_vnd: null,
    band_kwh: null,
    verdict: 'a-word-from-the-future',
  });
});
