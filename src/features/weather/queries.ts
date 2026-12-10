import { queryOptions } from '@tanstack/react-query';

import { fetchWeather } from './api';

export const weatherQuery = (homeId: string, lang: 'en' | 'vi') =>
  queryOptions({
    queryKey: ['weather', homeId, lang] as const,
    queryFn: ({ signal }) => fetchWeather(lang, signal),
    staleTime: 5 * 60_000,
  });
