import { queryOptions } from '@tanstack/react-query';

import { fetchBillForecast, fetchBillHistory, fetchDeviceForecasts, fetchRunningBill } from './api';

export const billingKeys = {
  all: ['billing'] as const,
  current: ['billing', 'current'] as const,
  forecast: ['billing', 'forecast'] as const,
  past: ['billing', 'past'] as const,
  deviceForecasts: ['billing', 'device-forecasts'] as const,
};

export const currentBillQuery = () =>
  queryOptions({
    queryKey: billingKeys.current,
    queryFn: ({ signal }) => fetchRunningBill(signal),
  });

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
