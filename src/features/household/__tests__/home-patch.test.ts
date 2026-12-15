import { home } from '@/features/household/fixtures';
import { buildHomePatch } from '@/features/household/home-patch';

const unchanged = {
  name: 'Thảo Điền',
  homeType: 'apartment',
  occupants: '3',
  area: '85',
  billingDay: 15,
  provinceCode: '79',
} as const;

test('sends only what changed, with a comma read as the decimal point', () => {
  expect(buildHomePatch(home, unchanged).patch).toEqual({});
  expect(
    buildHomePatch(home, { ...unchanged, name: ' Nhà mới ', area: '90,5', occupants: '' }).patch,
  ).toEqual({ name: 'Nhà mới', floor_area_m2: '90.5', occupants: null });
});

test('flags a blank name and non-numeric occupants or area', () => {
  const result = buildHomePatch(home, { ...unchanged, name: ' ', occupants: '2.5', area: 'x' });
  expect(result).toMatchObject({ nameValid: false, occupantsValid: false, areaValid: false });
});
