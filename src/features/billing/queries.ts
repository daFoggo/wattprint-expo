import { queryOptions } from '@tanstack/react-query';

import { mockResponse } from '@/lib/mock';

import { currentBill, emptyBill, pastBills } from './mock-data';

export const billingKeys = {
  current: ['billing', 'current'] as const,
  past: ['billing', 'past'] as const,
};

export const currentBillQuery = () =>
  queryOptions({
    queryKey: billingKeys.current,
    queryFn: () => mockResponse((scenario) => (scenario === 'empty' ? emptyBill : currentBill)),
  });

export const pastBillsQuery = () =>
  queryOptions({
    queryKey: billingKeys.past,
    queryFn: () => mockResponse((scenario) => (scenario === 'empty' ? [] : pastBills)),
  });
