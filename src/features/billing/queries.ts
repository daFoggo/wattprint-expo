import { queryOptions } from '@tanstack/react-query';

import { fetchBillForecast, fetchBillHistory, fetchDeviceForecasts, fetchRunningBill } from './api';

export const billingKeys = {
  current: ['billing', 'current'] as const,
  forecast: ['billing', 'forecast'] as const,
  past: ['billing', 'past'] as const,
  deviceForecasts: ['billing', 'device-forecasts'] as const,
};

export const runningBillQuery = () =>
  queryOptions({
    queryKey: billingKeys.current,
    queryFn: ({ signal }) => fetchRunningBill(signal),
  });

export const currentBillQuery = runningBillQuery;

export const billForecastQuery = () =>
  queryOptions({
    queryKey: billingKeys.forecast,
    queryFn: ({ signal }) => fetchBillForecast(signal),
  });

export const pastBillsQuery = () =>
  queryOptions({
    queryKey: billingKeys.past,
    queryFn: ({ signal }) => fetchBillHistory(signal),
  });

export const deviceForecastsQuery = () =>
  queryOptions({
    queryKey: billingKeys.deviceForecasts,
    queryFn: ({ signal }) => fetchDeviceForecasts(signal),
  });
