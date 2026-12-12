import { alertSources } from './sources';
import { previewCount, templatesFor, watchInput } from './templates';

it('previews and saves an above-threshold money alert with the same operator', () => {
  const sources = alertSources({ days: [], bills: [], power: [], price: 3000, locale: 'en' });
  const daily = templatesFor(sources, false).find((template) => template.key === 'daily')!;
  expect(previewCount([10, 20, 30], 10)).toBe(2);
  expect(
    watchInput({
      template: daily,
      value: 6000,
      price: 3000,
      repeat: false,
      deviceId: '',
      label: 'Daily',
    }),
  ).toMatchObject({ op: 'gt', threshold: 2 });
});
