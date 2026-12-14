import type { LineBandPoint } from '@/components/charts/line-chart';
import { VN_TIMEZONE } from '@/lib/format';

import type { DeviceCycle, PowerStep } from './schemas';

const STEP_MS = 5 * 60_000;

export type PowerChartData = {
  series: number[];
  bandPoints: LineBandPoint[];
  maxWatts: number;
  xLabelIndices: number[];
};

function isInAnyCycle(ts: number, cycles: readonly DeviceCycle[], endFallbackMs: number): boolean {
  const stepEnd = ts + STEP_MS;
  for (const cycle of cycles) {
    const cycleEnd = cycle.end ?? endFallbackMs;
    if (stepEnd > cycle.start && ts <= cycleEnd) return true;
  }
  return false;
}

export function buildPowerChartData(
  power: readonly PowerStep[],
  cycles: readonly DeviceCycle[],
): PowerChartData {
  if (power.length === 0) {
    return { series: [], bandPoints: [], maxWatts: 0, xLabelIndices: [] };
  }

  const series = power.map((step) => step.watts);
  const maxWatts = Math.max(0, ...series);
  const lastTs = power[power.length - 1].ts + STEP_MS;

  const bandPoints: LineBandPoint[] =
    maxWatts > 0 && cycles.length > 0
      ? power.map((step) =>
          isInAnyCycle(step.ts, cycles, lastTs) ? { low: 0, high: maxWatts } : null,
        )
      : power.map(() => null);

  const lastIndex = power.length - 1;
  const xLabelIndices =
    lastIndex === 0
      ? [0]
      : Array.from(
          new Set([0, Math.round(lastIndex / 3), Math.round((lastIndex * 2) / 3), lastIndex]),
        );

  return { series, bandPoints, maxWatts, xLabelIndices };
}

export function cycleDurationMinutes(cycle: DeviceCycle, nowMs: number): number {
  const endMs = cycle.end ?? nowMs;
  return Math.max(1, Math.round((endMs - cycle.start) / 60_000));
}

export function sortCyclesNewestFirst(cycles: readonly DeviceCycle[]): DeviceCycle[] {
  return [...cycles].sort((a, b) => (b.end ?? b.start) - (a.end ?? a.start));
}

export function formatVnTime(epochMs: number, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: VN_TIMEZONE,
  }).format(epochMs);
}
