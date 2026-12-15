import type { PointsArray } from 'victory-native';

export type LineBandPoint = {
  low: number;
  high: number;
} | null;

export type ChartDatum = {
  x: number;
  y: number | null;
  projected: number | null;
  comparison: number | null;
  bandLow: number | null;
  bandHigh: number | null;
};

export type BuiltLineChart = {
  count: number;
  data: ChartDatum[];
  hasPrimary: boolean;
  hasProjected: boolean;
  hasComparison: boolean;
  hasBand: boolean;
  refValue: number | null;
  minY: number;
  maxY: number;
};

export const finiteOrNull = (value: number | null | undefined): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;

export function buildLineChartData({
  series,
  projected,
  comparisonValues,
  bandPoints,
  referenceValue,
}: {
  series: readonly (number | null)[];
  projected?: readonly (number | null)[];
  comparisonValues?: readonly (number | null)[];
  bandPoints?: readonly LineBandPoint[];
  referenceValue?: number;
}): BuiltLineChart | null {
  const count = Math.max(
    series.length,
    projected?.length ?? 0,
    comparisonValues?.length ?? 0,
    bandPoints?.length ?? 0,
  );
  if (count === 0) return null;

  const data: ChartDatum[] = [];
  const allValues: number[] = [];
  let hasPrimary = false;
  let hasProjected = false;
  let hasComparison = false;
  let hasBand = false;

  for (let x = 0; x < count; x++) {
    const y = finiteOrNull(series[x]);
    const proj = finiteOrNull(projected?.[x]);
    const comp = finiteOrNull(comparisonValues?.[x]);
    const rawBand = bandPoints?.[x];
    const lowRaw = finiteOrNull(rawBand?.low);
    const highRaw = finiteOrNull(rawBand?.high);
    const bandLow = lowRaw !== null && highRaw !== null ? Math.min(lowRaw, highRaw) : null;
    const bandHigh = lowRaw !== null && highRaw !== null ? Math.max(lowRaw, highRaw) : null;

    if (y !== null) {
      hasPrimary = true;
      allValues.push(y);
    }
    if (proj !== null) {
      hasProjected = true;
      allValues.push(proj);
    }
    if (comp !== null) {
      hasComparison = true;
      allValues.push(comp);
    }
    if (bandLow !== null && bandHigh !== null) {
      hasBand = true;
      allValues.push(bandLow, bandHigh);
    }

    data.push({ x, y, projected: proj, comparison: comp, bandLow, bandHigh });
  }

  if (allValues.length === 0) return null;

  const refValue = finiteOrNull(referenceValue);
  if (refValue !== null) allValues.push(refValue);

  const minY = Math.min(0, ...allValues);
  const rawMaxY = Math.max(...allValues);
  const maxY = rawMaxY <= minY ? minY + 1 : rawMaxY;

  return {
    count,
    data,
    hasPrimary,
    hasProjected,
    hasComparison,
    hasBand,
    refValue,
    minY,
    maxY,
  };
}

// AreaRange connects its upper and reversed lower arrays into one polygon; splitting contiguous
// non-null runs keeps disjoint bands (such as device runs) from bridging across gaps or y=0.
export function splitBandSegments(
  upper: PointsArray,
  lower: PointsArray,
): { upper: PointsArray; lower: PointsArray }[] {
  const segments: { upper: PointsArray; lower: PointsArray }[] = [];
  let currentUpper: PointsArray = [];
  let currentLower: PointsArray = [];

  for (let i = 0; i < upper.length && i < lower.length; i++) {
    const u = upper[i];
    const l = lower[i];
    if (typeof u.y === 'number' && typeof l.y === 'number') {
      currentUpper.push(u);
      currentLower.push(l);
    } else {
      if (currentUpper.length >= 2) {
        segments.push({ upper: currentUpper, lower: currentLower });
      }
      currentUpper = [];
      currentLower = [];
    }
  }
  if (currentUpper.length >= 2) {
    segments.push({ upper: currentUpper, lower: currentLower });
  }
  return segments;
}
