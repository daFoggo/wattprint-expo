import { queryOptions } from '@tanstack/react-query';

import { fetchBillHistory, fetchCurrentBill } from './api';

export const billingKeys = {
  current: ['billing', 'current'] as const,
  past: ['billing', 'past'] as const,
};

export const currentBillQuery = () =>
  queryOptions({
    queryKey: billingKeys.current,
    queryFn: ({ signal }) => fetchCurrentBill(signal),
  });

export const pastBillsQuery = () =>
  queryOptions({
    queryKey: billingKeys.past,
    queryFn: ({ signal }) => fetchBillHistory(signal),
  });
