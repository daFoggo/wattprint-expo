import { SymbolView, type AndroidSymbol } from 'expo-symbols';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { withUniwind } from 'uniwind';

import { ListGroup, ListRow } from '@/components/list-group';
import { SheetHeader } from '@/components/sheet-header';
import { EmptyState } from '@/components/states/empty-state';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetScrollView,
} from '@/components/ui/actionsheet';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { weatherMood, type WeatherMood } from '@/features/weather/mood';
import type { Weather } from '@/features/weather/schemas';
import { formatNumber, formatVnDayLabel } from '@/lib/format';

const StyledSymbol = withUniwind(SymbolView);

// One colour per sky, as on the web card: the tint fills the card, the ink draws the glyph. Literal classes for Uniwind.
const MOODS: Record<WeatherMood, { symbol: AndroidSymbol; tint: string; ink: string }> = {
  clear: { symbol: 'sunny', tint: 'bg-weather-clear/15', ink: 'accent-weather-clear' },
  night: { symbol: 'nights_stay', tint: 'bg-weather-night/15', ink: 'accent-weather-night' },
  clouds: { symbol: 'cloud', tint: 'bg-weather-clouds/15', ink: 'accent-weather-clouds' },
  rain: { symbol: 'rainy', tint: 'bg-weather-rain/15', ink: 'accent-weather-rain' },
  storm: { symbol: 'thunderstorm', tint: 'bg-weather-storm/15', ink: 'accent-weather-storm' },
  snow: { symbol: 'ac_unit', tint: 'bg-weather-snow/15', ink: 'accent-weather-snow' },
  mist: { symbol: 'foggy', tint: 'bg-weather-mist/15', ink: 'accent-weather-mist' },
};

const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** A small pill with the sky and temperature, tinted by the sky; it opens the next 24 hours. */
export function WeatherPill({ weather }: { weather: Weather }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const [open, setOpen] = useState(false);
  const temp = (temperature: number) =>
    formatNumber(Math.abs(temperature) < 0.05 ? 0 : temperature, locale, {
      maximumFractionDigits: Math.abs(temperature) < 1 ? 1 : 0,
    });
  const hour = (at: number) =>
    formatVnDayLabel(at, locale, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const { next } = weather;
  const temperatures = next.map((slot) => slot.temperature);
  const wettest = next.reduce<(typeof next)[number] | null>(
    (best, slot) => (best && best.rainChance >= slot.rainChance ? best : slot),
    null,
  );
  const mood = MOODS[weatherMood(weather.sky)];
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('now.weatherNow', {
          temp: temp(weather.temperature),
          description: weather.description,
        })}
        onPress={() => setOpen(true)}
        className="min-h-12 items-end justify-center data-[active=true]:opacity-70"
      >
        {/* A 36 dp pill inside the 48 dp target, tinted by the sky like the web card. */}
        <View className="bg-card h-9 flex-row items-center gap-1.5 overflow-hidden rounded-full pr-3 pl-2.5">
          <View className={`absolute inset-0 ${mood.tint}`} />
          <StyledSymbol name={{ android: mood.symbol }} size={20} tintColorClassName={mood.ink} />
          <Text size="sm" className="text-foreground font-mono font-semibold tabular-nums">
            {`${temp(weather.temperature)}°C`}
          </Text>
        </View>
      </Pressable>
      <Actionsheet isOpen={open} onClose={() => setOpen(false)}>
        <ActionsheetBackdrop />
        <ActionsheetContent>
          <SheetHeader
            title={t('now.weather')}
            closeLabel={t('plan.close')}
            onClose={() => setOpen(false)}
          />
          <ActionsheetScrollView className="w-full" contentContainerClassName="gap-3 px-4 pb-6">
            <View className="px-1">
              <Text size="md" className="text-foreground font-semibold">
                {`${temp(weather.temperature)}°C · ${sentence(weather.description)}`}
              </Text>
              <Text size="sm" className="text-muted-foreground">
                {t('now.weatherConditions', {
                  feels: temp(weather.feelsLike),
                  humidity: formatNumber(weather.humidity / 100, locale, { style: 'percent' }),
                  wind: formatNumber(weather.windSpeed, locale, {
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 1,
                  }),
                })}
              </Text>
              <Text size="sm" className="text-muted-foreground">
                {t('now.weatherSource', {
                  place: weather.province,
                  time: hour(weather.observedAt),
                  source: weather.source === 'era5' ? 'ERA5' : 'OpenWeather',
                })}
              </Text>
              {wettest ? (
                <Text size="sm" className="text-muted-foreground tabular-nums">
                  {t('now.rainAt', {
                    percent: formatNumber(wettest.rainChance, locale, { style: 'percent' }),
                    time: hour(wettest.at),
                  })}
                </Text>
              ) : null}
            </View>
            {next.length ? (
              <ListGroup>
                <ListRow
                  title={t('now.next24')}
                  value={`${temp(Math.min(...temperatures))}–${temp(Math.max(...temperatures))}°C`}
                />
                {next.map((slot) => (
                  <ListRow
                    key={slot.at}
                    title={hour(slot.at)}
                    subtitle={t('now.rain', {
                      percent: formatNumber(slot.rainChance, locale, { style: 'percent' }),
                    })}
                    value={t('now.temperature', { temp: temp(slot.temperature) })}
                  />
                ))}
              </ListGroup>
            ) : (
              <EmptyState title={t('now.noWeatherAhead')} />
            )}
          </ActionsheetScrollView>
        </ActionsheetContent>
      </Actionsheet>
    </>
  );
}
