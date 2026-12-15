import { weatherMood } from '@/features/weather/mood';

test.each([
  ['01d', 'clear'],
  ['01n', 'night'],
  ['02d', 'clouds'],
  ['04n', 'clouds'],
  ['09d', 'rain'],
  ['10n', 'rain'],
  ['11d', 'storm'],
  ['13d', 'snow'],
  ['50n', 'mist'],
  ['', 'clouds'],
])('OpenWeather code %s reads as %s', (code, mood) => {
  expect(weatherMood(code)).toBe(mood);
});
