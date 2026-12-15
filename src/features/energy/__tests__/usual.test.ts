import { usualDelta } from '@/features/energy/usual';

const at = (ratio: number) => ({ expected: 10, actual: 10 * (1 + ratio) });

it('reads within 5% either way as usual, like the web bill summary', () => {
  expect(usualDelta(at(0.049), 3000)).toEqual({ kind: 'asUsual' });
  expect(usualDelta(at(-0.049), 3000)).toEqual({ kind: 'asUsual' });
});

it('names a 5% or larger gap with its share and its cost at the cycle price', () => {
  expect(usualDelta(at(0.05), 3000)).toEqual({
    kind: 'higher',
    ratio: expect.closeTo(0.05),
    money: expect.closeTo(1500),
  });
  expect(usualDelta(at(-0.2), 3000)).toEqual({
    kind: 'lower',
    ratio: expect.closeTo(-0.2),
    money: expect.closeTo(6000),
  });
});

it('leaves the cost out without a price and says nothing without a usual day', () => {
  expect(usualDelta(at(0.3), null)).toMatchObject({ kind: 'higher', money: null });
  expect(usualDelta({ expected: 0, actual: 2 }, 3000)).toBeNull();
  expect(usualDelta(null, 3000)).toBeNull();
});
