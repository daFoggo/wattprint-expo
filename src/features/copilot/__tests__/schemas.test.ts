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
