import { ApiError, errorCode } from '@/lib/errors';
import { apiClient } from '@/lib/auth/session';

import { toWeather, weatherReadSchema } from './schemas';

export async function fetchWeather(lang: 'en' | 'vi', signal?: AbortSignal) {
  try {
    const weather = await apiClient.request(`/energy/weather?lang=${lang}`, {
      schema: weatherReadSchema,
      signal,
    });
    return toWeather(weather);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      const code = errorCode(error);
      if (code === 'home_location_unset') return 'unset' as const;
      if (code === 'home_not_found') return null;
    }
    throw error;
  }
}
