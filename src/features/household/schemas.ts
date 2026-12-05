import { z } from 'zod';

export const homeSchema = z.object({
  id: z.string(),
  name: z.string(),
  role: z.enum(['owner', 'member', 'viewer']),
  detail: z.enum(['hourly', 'daily']),
  isDemo: z.boolean(),
  province: z.string().nullable(),
});
export type Home = z.infer<typeof homeSchema>;

export const homeProfileSchema = z.object({
  type: z.enum(['apartment', 'house', 'other']).nullable(),
  area: z.number().min(1).max(10_000).nullable(),
  occupants: z.number().int().min(1).max(30).nullable(),
  billingDay: z.number().int().min(1).max(28),
});
export type HomeProfile = z.infer<typeof homeProfileSchema>;

export const householdSettingsSchema = z.object({
  profile: homeProfileSchema,
  members: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      role: z.enum(['owner', 'member']),
      detail: homeSchema.shape.detail,
    }),
  ),
});
export type HouseholdSettings = z.infer<typeof householdSettingsSchema>;
