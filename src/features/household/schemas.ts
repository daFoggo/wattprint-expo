import { z } from 'zod';

const homeProfileSchema = z.object({
  type: z.enum(['apartment', 'house', 'other']).nullable(),
  // The backend keeps two decimals; a tolerance because 72.57 * 100 is not an integer in floats.
  area: z
    .number()
    .min(1)
    .max(10_000)
    .refine((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6)
    .nullable(),
  occupants: z.number().int().min(1).max(30).nullable(),
  billingDay: z.number().int().min(1).max(28),
});
export type HomeProfile = z.infer<typeof homeProfileSchema>;

export const homePatchSchema = z
  .object({
    name: z.string().trim().min(1).max(255),
    home_type: homeProfileSchema.shape.type,
    floor_area_m2: z
      .string()
      .regex(/^\d+(?:\.\d{1,2})?$/)
      .refine((value) => homeProfileSchema.shape.area.safeParse(Number(value)).success)
      .nullable(),
    occupants: homeProfileSchema.shape.occupants,
    billing_cycle_day: homeProfileSchema.shape.billingDay,
    province_code: z.string().max(16).nullable(),
  })
  .partial()
  .strict();

export const homeSchema = z.object({
  id: z.string(),
  name: z.string(),
  role: z.enum(['owner', 'member', 'viewer']),
  detail: z.enum(['hourly', 'daily']),
  isDemo: z.boolean(),
  province: z.string().nullable(), // province code
  profile: homeProfileSchema,
});
export type Home = z.infer<typeof homeSchema>;

export type Member = {
  id: string;
  name: string;
  email: string | null;
  role: 'owner' | 'member';
  detail: Home['detail'];
};

// Backend HomeRead (snake_case).
export const homeReadSchema = z.object({
  id: z.string(),
  name: z.string(),
  role: homeSchema.shape.role,
  detail: z.enum(['full', 'daily']),
  province_code: z.string().nullish(),
  home_type: homeProfileSchema.shape.type.nullish(),
  floor_area_m2: z.union([z.string(), z.number()]).nullish(), // Decimal arrives as a string
  occupants: z.number().nullish(),
  billing_cycle_day: z.number(),
});

export const toDetail = (detail: 'full' | 'daily') => (detail === 'full' ? 'hourly' : 'daily');

export const toHome = (read: z.infer<typeof homeReadSchema>): Home => ({
  id: read.id,
  name: read.name,
  role: read.role,
  detail: toDetail(read.detail),
  // Same rule as the web app: a viewer only ever sees a demo home.
  isDemo: read.role === 'viewer',
  province: read.province_code ?? null,
  profile: {
    type: read.home_type ?? null,
    area: read.floor_area_m2 == null ? null : Number(read.floor_area_m2),
    occupants: read.occupants ?? null,
    billingDay: read.billing_cycle_day,
  },
});

const demoDeviceSchema = z.object({
  label: z.string(),
  name: z.string(),
});

export const demoHomeOptionSchema = z.object({
  key: z.string(),
  house: z.number().int(),
  name: z.string(),
  devices: z.array(demoDeviceSchema),
});
export type DemoHomeOption = z.infer<typeof demoHomeOptionSchema>;

export const memberReadSchema = z.object({
  user_id: z.string(),
  name: z.string().nullish(),
  email: z.string().nullish(),
  role: z.enum(['owner', 'member']),
  detail: z.enum(['full', 'daily']),
});
export const inviteSchema = z
  .object({
    code: z.string(),
    expires_at: z.iso.datetime({ offset: true }),
  })
  .transform(({ expires_at, ...rest }) => ({ ...rest, expiresAt: expires_at }));

export const provinceSchema = z.object({ code: z.string(), name: z.string() });

// Backend HomeUpdate: omitted fields stay unchanged and null clears optional fields.
export type HomePatch = z.infer<typeof homePatchSchema>;

export const inviteCodeSchema = z.string().trim().min(1).max(32);
