import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import type { weatherQuery } from '@/features/weather/queries';

import { WeatherPill } from './weather-pill';

/** Owns the weather query, so late weather rerenders only this corner of Now. */
export function NowWeather({
  query,
  canSetProvince,
}: {
  query: ReturnType<typeof weatherQuery> & { enabled: boolean };
  canSetProvince: boolean;
}) {
  const { t } = useTranslation();
  const weather = useQuery(query);
  if (weather.isError || !weather.data) return null;
  if (weather.data !== 'unset') return <WeatherPill weather={weather.data} />;
  return canSetProvince ? (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push('/settings/home')}
      className="min-h-12 justify-center px-2"
    >
      <Text size="sm" className="text-primary-strong">
        {t('now.setWeatherProvince')}
      </Text>
    </Pressable>
  ) : null;
}
