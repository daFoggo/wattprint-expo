export type WeatherMood = 'clear' | 'night' | 'clouds' | 'rain' | 'storm' | 'snow' | 'mist';

/** OpenWeather icon codes: "01d" is clear by day, "10n" rain at night (openweathermap.org/weather-conditions). */
export function weatherMood(code: string): WeatherMood {
  const group = code.slice(0, 2);
  if (group === '01') return code.endsWith('n') ? 'night' : 'clear';
  if (group === '09' || group === '10') return 'rain';
  if (group === '11') return 'storm';
  if (group === '13') return 'snow';
  if (group === '50') return 'mist';
  return 'clouds';
}
