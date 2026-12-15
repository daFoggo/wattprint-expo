export function nowMeasurements(
  granularity: 'daily' | 'hourly',
  overview: { todayKwh: number | null; watts: number | null } | null | undefined,
  bill: { todayKwh: number | null; todayAmount: number | null } | null | undefined,
  devices: readonly { todayKwh: number }[] | undefined,
) {
  const daily = granularity === 'daily';
  const usage = daily
    ? (bill?.todayKwh ?? overview?.todayKwh ?? null)
    : (overview?.todayKwh ?? (bill?.todayKwh || null));
  const hasUsableData = usage !== null || (devices?.some((device) => device.todayKwh > 0) ?? false);
  const canShowMeasurements = hasUsableData || (!daily && overview?.watts != null);

  const cost = usage === null ? null : (bill?.todayAmount ?? null);
  return { usage, canShowMeasurements, cost };
}
