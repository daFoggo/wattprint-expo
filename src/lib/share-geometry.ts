export type Rect = { x: number; y: number; width: number; height: number };

/**
 * Split-in-half treemap in percent of the box. `values` come biggest first; `aspect` is the box's
 * width over its height, so each cut goes across the longer side. Very lopsided areas are evened
 * out: the labels carry the true figures.
 */
export function treemapRects(values: readonly number[], aspect: number): Rect[] {
  const split = (items: readonly number[], box: Rect): Rect[] => {
    if (items.length <= 1) return items.length ? [box] : [];
    const total = items.reduce((sum, value) => sum + value, 0);
    let cut = 1;
    let head = items[0]!;
    while (cut < items.length - 1 && head + items[cut]! / 2 < total / 2) head += items[cut++]!;
    // A cut never takes less than a quarter: a thinner tile cannot hold its label or take a finger.
    const ratio = Math.min(Math.max(head / total, 0.25), 0.75);
    const wide = box.width * aspect >= box.height;
    const first = wide
      ? { ...box, width: box.width * ratio }
      : { ...box, height: box.height * ratio };
    const second = wide
      ? { ...box, x: box.x + first.width, width: box.width - first.width }
      : { ...box, y: box.y + first.height, height: box.height - first.height };
    return [...split(items.slice(0, cut), first), ...split(items.slice(cut), second)];
  };
  return split(values, { x: 0, y: 0, width: 100, height: 100 });
}
