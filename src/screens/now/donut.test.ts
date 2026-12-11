import { sliceAt } from './donut';

test('finds the slice under a touch, clockwise from the top', () => {
  const shares = [0.25, 0.5, 0.25];
  expect(sliceAt(110, 10, 200, shares)).toBe(0);
  expect(sliceAt(100, 190, 200, shares)).toBe(1);
  expect(sliceAt(10, 90, 200, shares)).toBe(2);
});

test('ignores the hole, the corners and hidden slices', () => {
  expect(sliceAt(100, 100, 200, [1])).toBeNull();
  expect(sliceAt(2, 2, 200, [1])).toBeNull();
  expect(sliceAt(110, 10, 200, [0, 1])).toBe(1);
});
