import { treemapRects } from '@/screens/now/share-geometry';

test('treemap areas match the shares and fill the box without overlap', () => {
  const values = [50, 25, 15, 10];
  const rects = treemapRects(values, 2);
  rects.forEach((rect, i) => expect(rect.width * rect.height).toBeCloseTo(values[i]! * 100));
  for (const [i, a] of rects.entries()) {
    for (const b of rects.slice(i + 1)) {
      const overlaps =
        a.x < b.x + b.width - 1e-6 &&
        b.x < a.x + a.width - 1e-6 &&
        a.y < b.y + b.height - 1e-6 &&
        b.y < a.y + a.height - 1e-6;
      expect(overlaps).toBe(false);
    }
  }
});

test('treemap of one or no value', () => {
  expect(treemapRects([5], 2)).toEqual([{ x: 0, y: 0, width: 100, height: 100 }]);
  expect(treemapRects([], 2)).toEqual([]);
});

test('no tile gets too thin for its label, however lopsided the values', () => {
  // The dashboard box in dp; its values are floored at a tenth of the total before they get here.
  const [width, height] = [328, 256];
  for (const values of [
    [94, 10],
    [94, 15],
    [94, 10, 10],
    [94, 10, 10, 10],
    [40, 30, 20, 10],
    [30, 20, 15, 12, 12, 11],
  ]) {
    for (const rect of treemapRects(values, 1.5)) {
      expect((rect.width / 100) * width).toBeGreaterThanOrEqual(64);
      expect((rect.height / 100) * height).toBeGreaterThanOrEqual(48);
    }
  }
});
