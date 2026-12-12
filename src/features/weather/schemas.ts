import { z } from 'zod';

const sky = z.object({ description: z.string(), icon: z.string() });

export const weatherReadSchema = z.object({
  province: z.string(),
  source: z.enum(['openweather', 'era5']),
  now: z.object({
    dt: z.number().int(),
    temp: z.number(),
    feels_like: z.number(),
    humidity: z.number().int(),
    wind_speed: z.number(),
    sky,
  }),
  next: z.array(z.object({ dt: z.number().int(), temp: z.number(), pop: z.number(), sky })),
});

export const toWeather = ({ province, source, now, next }: z.infer<typeof weatherReadSchema>) => ({
  province,
  source,
  feelsLike: now.feels_like,
  humidity: now.humidity,
  windSpeed: now.wind_speed,
  observedAt: now.dt * 1000,
  temperature: now.temp,
  description: now.sky.description,
  sky: now.sky.icon,
  next: next.map(({ dt, temp, pop }) => ({ at: dt * 1000, temperature: temp, rainChance: pop })),
});

export type Weather = ReturnType<typeof toWeather>;
