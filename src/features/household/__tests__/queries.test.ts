import { QueryClient } from '@tanstack/react-query';

import { fetchCurrentHome } from '@/features/household/api';
import { dailyHome, home } from '@/test/fixtures/household';
import { homeQuery, householdKeys } from '@/features/household/queries';

jest.mock('@/features/household/api', () => ({ fetchCurrentHome: jest.fn() }));

test('drops cached detailed data once the server confirms reduced access for the same home', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  const oldReading = ['devices', 'detail', 'example'];
  const oldSeries = ['energy', home.id, 'power', 'day'];
  client.setQueryData(householdKeys.home, home);
  client.setQueryData(oldReading, { watts: 560 });
  client.setQueryData(oldSeries, [560]);
  jest.mocked(fetchCurrentHome).mockResolvedValue({ ...dailyHome, id: home.id });

  const result = await client.query({ ...homeQuery(), staleTime: 0 });

  expect(result?.detail).toBe('daily');
  expect(client.getQueryData(oldReading)).toBeUndefined();
  expect(client.getQueryData(oldSeries)).toBeUndefined();
  client.clear();
});

test.each([
  ['another home', { ...home, id: 'other-home' }],
  ['no home', null],
])('drops cached data when the current home becomes %s', async (_case, next) => {
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  const bill = ['billing', 'current'];
  client.setQueryData(householdKeys.home, home);
  client.setQueryData(bill, { kwh: 260 });
  jest.mocked(fetchCurrentHome).mockResolvedValue(next);

  await client.query({ ...homeQuery(), staleTime: 0 });

  expect(client.getQueryData(bill)).toBeUndefined();
  client.clear();
});

test('keeps cached data when a refetch returns the same home', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  const bill = ['billing', 'current'];
  client.setQueryData(householdKeys.home, home);
  client.setQueryData(bill, { kwh: 260 });
  jest.mocked(fetchCurrentHome).mockResolvedValue({ ...home });

  await client.query({ ...homeQuery(), staleTime: 0 });

  expect(client.getQueryData(bill)).toEqual({ kwh: 260 });
  client.clear();
});
