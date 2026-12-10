import { z } from 'zod';

const timestamp = z.iso.datetime({ offset: true });

export const overviewReadSchema = z.object({
  live: z.object({ ts: timestamp, watts: z.number() }).nullable(),
  today: z.object({ kwh: z.number() }).nullable(),
});

export const expectedReadSchema = z.array(
  z.object({
    ts: timestamp,
    p50: z.number(),
    kwh: z.number().nullable(),
  }),
);

export const yesterdayReadSchema = z.array(
  z.object({
    ts: timestamp,
    energy_wh: z.number(),
  }),
);

export const activityReadSchema = z.array(
  z.object({
    start: z.number().int(),
    end: z.number().int().nullable(),
    kwh: z.number(),
    device: z.uuid(),
    name: z.string(),
  }),
);

export const toActivity = (run: z.infer<typeof activityReadSchema>[number]) => ({
  ...run,
  at: run.end ?? run.start,
});

export type Activity = ReturnType<typeof toActivity>;
