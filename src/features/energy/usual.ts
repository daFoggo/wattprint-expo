// Within 5% either way reads "as usual", as on the web bill summary (bill-summary.tsx).
const AS_USUAL = 0.05;

export type UsualDelta =
  { kind: 'asUsual' } | { kind: 'higher' | 'lower'; ratio: number; money: number | null };

/** Today so far against the usual day at this hour; `money` is the kWh gap at the cycle price. */
export function usualDelta(
  usual: { actual: number; expected: number } | null | undefined,
  vndPerKwh: number | null,
): UsualDelta | null {
  if (!usual || usual.expected <= 0) return null;
  const ratio = (usual.actual - usual.expected) / usual.expected;
  if (Math.abs(ratio) < AS_USUAL) return { kind: 'asUsual' };
  return {
    kind: ratio > 0 ? 'higher' : 'lower',
    ratio,
    money: vndPerKwh === null ? null : Math.abs(usual.actual - usual.expected) * vndPerKwh,
  };
}
