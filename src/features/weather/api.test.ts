import { apiClient } from '@/lib/session';
import { fetchWeather } from './api';

jest.mock('@/lib/session', () => ({ apiClient: { request: jest.fn() } }));

test('requests the display language and converts weather seconds to milliseconds', async () => {
  const request = jest.mocked(apiClient.request);
  const sky = { description: 'Sunny', icon: '01d' };
  request.mockImplementation(async (_path, options) =>
    options.schema.parse({
      province: 'Hanoi',
      source: 'era5',
      now: { dt: 1796936400, temp: 28, feels_like: 30, humidity: 80, wind_speed: 2, sky },
      next: [{ dt: 1796947200, temp: 27, pop: 0.2, sky }],
    }),
  );
  expect(await fetchWeather('en')).toEqual({
    observedAt: 1796936400000,
    temperature: 28,
    description: 'Sunny',
    sky: '01d',
    next: [{ at: 1796947200000, temperature: 27, rainChance: 0.2 }],
  });
  expect(request).toHaveBeenCalledWith('/energy/weather?lang=en', expect.anything());
});
