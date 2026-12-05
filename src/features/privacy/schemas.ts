import { z } from 'zod';

const level = z.enum(['hourly', 'daily']);

export const privacySchema = z.object({
  voice: z.boolean(),
  wappiLevel: level,
  kept: z.array(
    z.object({
      level: z.enum(['raw', '1m', '1h', '1d']),
      keepDays: z.number().int().positive().nullable(),
      oldest: z.iso.date().nullable(),
    }),
  ),
});
export type Privacy = z.infer<typeof privacySchema>;

export const disclosureSchema = z.object({
  id: z.string(),
  at: z.iso.datetime({ offset: true }),
  recipient: z.string(),
  kind: z.enum(['question', 'speech', 'mail']),
  level: level.nullable(),
});
export type Disclosure = z.infer<typeof disclosureSchema>;
