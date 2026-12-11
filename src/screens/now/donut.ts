// Which slice a touch on the ring lands in. Slices run clockwise from twelve o'clock; the hole and the corners are none.
export function sliceAt(x: number, y: number, size: number, shares: number[]) {
  const dx = x - size / 2;
  const dy = y - size / 2;
  const distance = Math.hypot(dx, dy);
  if (distance < size * 0.34 || distance > size / 2) return null;
  const turn = (Math.atan2(dx, -dy) / (2 * Math.PI) + 1) % 1;
  let end = 0;
  for (const [index, share] of shares.entries()) {
    end += share;
    if (turn < end) return index;
  }
  return null;
}
