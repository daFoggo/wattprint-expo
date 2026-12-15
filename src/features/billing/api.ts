import { z } from 'zod';

import { ApiError, errorCode } from '@/lib/errors';
import { apiClient } from '@/lib/auth/session';

import {
  currentBillReadSchema,
  forecastReadSchema,
  pastBillReadSchema,
  toBillForecast,
  toPastBill,
  toRunningBill,
  type BillForecast,
  type PastBill,
  type RunningBill,
} from './schemas';
import {
  deviceForecastsReadSchema,
  toDeviceForecasts,
  type DeviceForecasts,
} from './device-forecast-schemas';

const NO_BILL_CODES = new Set(['home_not_found', 'tariff_not_found']);
const NO_HISTORY_CODES = new Set(['home_not_found']);
const NO_FORECAST_CODES = ['home_not_found', 'tariff_not_found', 'forecast_unavailable'] as const;

type DeviceForecastsResult =
  | { status: 'available'; data: DeviceForecasts }
  | {
      status: 'unavailable';
      reason: (typeof NO_FORECAST_CODES)[number];
    };

const isMissingCode = (error: unknown, codes: ReadonlySet<string>) => {
  if (!(error instanceof ApiError) || error.status !== 404) return false;
  const code = errorCode(error);
  return code !== undefined && codes.has(code);
};

function forecastUnavailableReason(error: unknown) {
  if (!(error instanceof ApiError) || error.status !== 404) return undefined;
  const code = errorCode(error);
  return NO_FORECAST_CODES.find((reason) => reason === code);
}

export async function fetchRunningBill(signal?: AbortSignal): Promise<RunningBill | null> {
  try {
    const read = await apiClient.request('/billing/current', {
      schema: currentBillReadSchema,
      signal,
    });
    return toRunningBill(read);
  } catch (error) {
    if (isMissingCode(error, NO_BILL_CODES)) return null;
    throw error;
  }
}

export async function fetchBillForecast(signal?: AbortSignal): Promise<BillForecast | null> {
  try {
    const read = await apiClient.request('/billing/forecast', {
      schema: forecastReadSchema,
      signal,
    });
    return toBillForecast(read);
  } catch (error) {
    if (forecastUnavailableReason(error)) return null;
    throw error;
  }
}

export async function fetchBillHistory(signal?: AbortSignal): Promise<PastBill[]> {
  try {
    const rows = await apiClient.request('/billing/history', {
      schema: z.array(pastBillReadSchema),
      signal,
    });
    return rows.map(toPastBill);
  } catch (error) {
    if (isMissingCode(error, NO_HISTORY_CODES)) return [];
    throw error;
  }
}

export async function fetchDeviceForecasts(signal?: AbortSignal): Promise<DeviceForecastsResult> {
  try {
    const read = await apiClient.request('/billing/devices/forecast', {
      schema: deviceForecastsReadSchema,
      signal,
    });
    return { status: 'available', data: toDeviceForecasts(read) };
  } catch (error) {
    const reason = forecastUnavailableReason(error);
    if (reason) return { status: 'unavailable', reason };
    throw error;
  }
}
