import { formatNumber, getDateTimeFormatter, VN_TIMEZONE } from '@/lib/format';

import type { Widget } from '@/features/copilot/schemas';

type Chart = Extract<Widget, { kind: 'chart' }>;
type Series = { id: string; label: string; values: number[] };

type ChartView =
  | { view: 'area' | 'donut' | 'kpi'; series: Series[]; unit?: string }
  | { view: 'combo'; series: Series[]; average: number[]; unit?: string }
  | { view: 'table' };

export function chartView(chart: Chart): ChartView {
  const series: Series[] = [];
  for (const [index, row] of chart.series.entries()) {
    if (row.values.length === 0 || row.values.some((value) => value === null)) {
      return { view: 'table' };
    }
    series.push({ id: String(index), label: row.label, values: row.values as number[] });
  }
  if (!series.length) return { view: 'table' };
  const units = new Set(chart.series.map((row) => row.unit));
  const unit = units.size === 1 ? (chart.series[0]?.unit ?? undefined) : undefined;
  switch (chart.type) {
    case 'line':
    case 'area':
      return { view: 'area', series, unit };
    case 'bar': {
      if (series.length > 1) return { view: 'area', series, unit };
      const values = series[0].values;
      const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
      return { view: 'combo', series, average: values.map(() => mean), unit };
    }
    case 'donut':
      return series.length === 1 ? { view: 'donut', series, unit } : { view: 'table' };
    case 'kpi':
      return { view: 'kpi', series, unit };
    case 'table':
      return { view: 'table' };
  }
}

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;
const ZONED = /(Z|[+-]\d{2}:?\d{2})$/;
const vnClock = getDateTimeFormatter('en-GB', {
  timeZone: VN_TIMEZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

// A label with a zone (17:00Z) is Vietnam midnight when it reads 00:00 there; a bare one already is Vietnam time.
const isMidnight = (label: string) =>
  (ZONED.test(label) ? vnClock.format(new Date(label)) : label.slice(11, 16)) === '00:00';

export function axisLabels(labels: string[], locale: string): string[] {
  if (!labels.length || !labels.every((label) => ISO.test(label))) return labels;
  const days = labels.every(isMidnight);
  const day = getDateTimeFormatter(locale, {
    timeZone: VN_TIMEZONE,
    day: 'numeric',
    month: 'numeric',
  });
  if (days) return labels.map((label) => day.format(new Date(label)));
  const time = getDateTimeFormatter(locale, {
    timeZone: VN_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const oneDay = new Set(labels.map((label) => day.format(new Date(label)))).size === 1;
  return labels.map((label) => {
    const date = new Date(label);
    return oneDay ? time.format(date) : `${time.format(date)} ${day.format(date)}`;
  });
}

export function tableCell(value: string | number | null, locale: string): string {
  if (value === null) return '';
  if (typeof value === 'number') {
    return formatNumber(value, locale, { maximumFractionDigits: 2 });
  }
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  if (!dateOnly && !ISO.test(value)) return value;
  const midnight = dateOnly || isMidnight(value);
  const date = new Date(value);
  const day = getDateTimeFormatter(locale, {
    timeZone: VN_TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
  if (midnight) return day;
  const time = getDateTimeFormatter(locale, {
    timeZone: VN_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date);
  return `${time} ${day}`;
}

// Backend sets watch expiry at 00:00 ICT of the next day; subtract 1 ms to display the last active day.
export function formatWatchUntil(endsAt: string, locale: string): string {
  return getDateTimeFormatter(locale, {
    timeZone: VN_TIMEZONE,
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
  }).format(Date.parse(endsAt) - 1);
}
