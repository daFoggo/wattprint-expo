import { queryOptions } from '@tanstack/react-query';

import { fetchWeather } from './api';

export const weatherKeys = { home: (homeId: string) => ['weather', homeId] as const };

export const weatherQuery = (homeId: string, lang: 'en' | 'vi', province: string | null = null) =>
  queryOptions({
    queryKey: [...weatherKeys.home(homeId), lang, province] as const,
    queryFn: ({ signal }) => fetchWeather(lang, signal),
    staleTime: 5 * 60_000,
  });
