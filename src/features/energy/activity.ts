import type { Activity } from './schemas';

const HOUR = 3_600_000;

export type ActivityHour = { hour: number; runs: Activity[]; kwh: number };

/**
 * Runs (newest first, as `fetchActivity` returns them) grouped by the hour they ended in. Vietnam is a whole number
 * of hours from UTC, so a UTC hour boundary is a Vietnam one.
 */
export function activityByHour(activity: Activity[]): ActivityHour[] {
  const hours: ActivityHour[] = [];
  for (const run of activity) {
    const hour = run.at - (run.at % HOUR);
    let group = hours.at(-1);
    if (group?.hour !== hour) {
      group = { hour, runs: [], kwh: 0 };
      hours.push(group);
    }
    group.runs.push(run);
    group.kwh += run.kwh;
  }
  return hours;
}
