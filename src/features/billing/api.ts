import { z } from 'zod';

import { ApiError, errorCode } from '@/lib/errors';
import { apiClient } from '@/lib/session';

import {
  currentBillReadSchema,
  forecastReadSchema,
  pastBillReadSchema,
  toBill,
  toPastBill,
  type CurrentBill,
  type PastBill,
} from './schemas';

// 404 `forecast_unavailable`: too few full days of readings, which is data (no forecast), not a failure.
const forecastOrNull = async (signal?: AbortSignal) => {
  try {
    return await apiClient.request('/billing/forecast', { schema: forecastReadSchema, signal });
  } catch (error) {
    if (error instanceof ApiError && errorCode(error) === 'forecast_unavailable') return null;
    throw error;
  }
};

export async function fetchCurrentBill(signal?: AbortSignal): Promise<CurrentBill> {
  const [read, forecast] = await Promise.all([
    apiClient.request('/billing/current', { schema: currentBillReadSchema, signal }),
    forecastOrNull(signal),
  ]);
  return toBill(read, forecast);
}

export async function fetchBillHistory(signal?: AbortSignal): Promise<PastBill[]> {
  const rows = await apiClient.request('/billing/history', {
    schema: z.array(pastBillReadSchema),
    signal,
  });
  return rows.map(toPastBill);
}
