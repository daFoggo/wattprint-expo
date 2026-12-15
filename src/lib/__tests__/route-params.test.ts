import { firstParam } from '@/lib/route-params';

test('returns a string param as-is, the first element of an array, or undefined', () => {
  expect(firstParam('abc')).toBe('abc');
  expect(firstParam(['first', 'second'])).toBe('first');
  expect(firstParam([])).toBeUndefined();
  expect(firstParam(undefined)).toBeUndefined();
});
