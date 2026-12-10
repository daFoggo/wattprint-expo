import { ApiError, errorCode } from '@/lib/errors';
import { apiClient } from '@/lib/session';

import { toWeather, weatherReadSchema } from './schemas';

export async function fetchWeather(lang: 'en' | 'vi', signal?: AbortSignal) {
  try {
    const weather = await apiClient.request(`/energy/weather?lang=${lang}`, {
      schema: weatherReadSchema,
      signal,
    });
    return toWeather(weather);
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.status === 404 &&
      errorCode(error) === 'home_location_unset'
    ) {
      return null;
    }
    throw error;
  }
}
