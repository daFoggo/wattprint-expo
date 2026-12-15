import { apiClient } from '@/lib/auth/session';
import { ApiError } from '@/lib/errors';
import { fetchWeather } from '@/features/weather/api';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));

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
    province: 'Hanoi',
    source: 'era5',
    observedAt: 1796936400000,
    temperature: 28,
    feelsLike: 30,
    humidity: 80,
    windSpeed: 2,
    description: 'Sunny',
    sky: '01d',
    next: [{ at: 1796947200000, temperature: 27, rainChance: 0.2 }],
  });
  expect(request).toHaveBeenCalledWith('/energy/weather?lang=en', expect.anything());
});

test('distinguishes a home with no province from an account with no home', async () => {
  const request = jest.mocked(apiClient.request);
  request.mockRejectedValueOnce(new ApiError(404, 'No location', { code: 'home_location_unset' }));
  request.mockRejectedValueOnce(new ApiError(404, 'No home', { code: 'home_not_found' }));
  await expect(fetchWeather('vi')).resolves.toBe('unset');
  await expect(fetchWeather('vi')).resolves.toBeNull();
});
