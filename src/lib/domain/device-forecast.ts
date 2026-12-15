export const DEVICE_FACTORS = [
  'temperature',
  'humidity',
  'sun',
  'rain',
  'calendar',
  'occupancy',
  'trend',
  'other',
] as const;
export type DeviceFactorKey = (typeof DEVICE_FACTORS)[number];

export const DEVICE_ADVICE_KEYS = [
  'fewer_runs',
  'heater_setpoint',
  'heater_earlier_off',
  'kettle_fill',
  'fridge_check',
] as const;
export type DeviceAdviceKey = (typeof DEVICE_ADVICE_KEYS)[number];

export type DeviceForecastDay = {
  date: string;
  kwh: number | null;
  kwhP10: number | null;
  kwhP90: number | null;
  amount: number | null;
};

export type DeviceForecastFactorBase = {
  key: DeviceFactorKey;
  kwhDay: number;
  now: number | null;
  before: number | null;
};

export type DeviceForecastAdvice = {
  key: DeviceAdviceKey;
  savedKwh: number;
  savedAmount: number;
  avoidsTier: number | null;
  params: Record<string, number>;
};

export type DeviceForecastExplainBase<
  TFactor extends DeviceForecastFactorBase = DeviceForecastFactorBase,
> = {
  usualKwhDay: number;
  forecastKwhDay: number;
  explainable: boolean;
  factors: TFactor[];
  busiest: DeviceForecastDay | null;
};

export type DeviceForecastBase<
  TFactor extends DeviceForecastFactorBase = DeviceForecastFactorBase,
> = {
  simulated: boolean;
  method: 'model' | 'weekday';
  confidence: 'high' | 'medium' | 'low';
  nextDays: DeviceForecastDay[];
  kwh: number;
  kwhP10: number | null;
  kwhP90: number | null;
  amount: number;
  explain: DeviceForecastExplainBase<TFactor> | null;
};

/** Next 7 days kWh and VND totals across days that have a forecast. */
export function forecastWeekTotals(days: readonly DeviceForecastDay[]): {
  kwh: number;
  amount: number;
} {
  return days.reduce(
    (acc, day) => ({
      kwh: acc.kwh + (day.kwh ?? 0),
      amount: acc.amount + (day.amount ?? 0),
    }),
    { kwh: 0, amount: 0 },
  );
}

/** The week against usual: "up" or "down" by whole percent, or "same" within 5%. */
export function forecastVersusUsual(
  explain: Pick<DeviceForecastExplainBase, 'usualKwhDay' | 'forecastKwhDay'>,
): {
  dir: 'up' | 'down' | 'same';
  pct: number;
} {
  if (explain.usualKwhDay <= 0) return { dir: 'same', pct: 0 };
  const change = (explain.forecastKwhDay - explain.usualKwhDay) / explain.usualKwhDay;
  const pct = Math.round(Math.abs(change) * 100);
  return { dir: pct < 5 ? 'same' : change > 0 ? 'up' : 'down', pct };
}
