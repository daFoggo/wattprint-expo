import { MOCK_NOW } from '@/lib/mock';

export const startDates = Array.from({ length: 7 }, (_, offset) => {
  const date = new Date(MOCK_NOW);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
});

export function planDateFormatter(language: string) {
  return new Intl.DateTimeFormat(language, { day: 'numeric', month: 'short', timeZone: 'UTC' });
}

export function formatPlanPeriod(format: Intl.DateTimeFormat, startDate: string, endDate: string) {
  return `${format.format(new Date(startDate))} – ${format.format(new Date(endDate))}`;
}
