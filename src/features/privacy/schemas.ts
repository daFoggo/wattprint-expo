import { z } from 'zod';

// Backend shapes (snake_case), as in the web app's features/privacy/schemas.ts.

export const aiDetailSchema = z.enum(['daily', 'hourly']);
export type AiDetail = z.infer<typeof aiDetailSchema>;

// GET /homes/current/privacy: what is kept of the home's use, for how long, since when.
export const privacySchema = z.object({
  levels: z.array(
    z.object({
      level: z.enum(['raw', '1m', '1h', '1d']),
      keep_days: z.number().int().nullable(),
      oldest: z.iso.date().nullable(),
    }),
  ),
  erased_before: z.iso.date().nullable(),
  can_erase: z.boolean(),
});
export type Privacy = z.infer<typeof privacySchema>;

// The two fields of GET /homes/current this feature needs.
export const aiHomeSchema = z.object({ ai_detail_effective: aiDetailSchema });

export const consentSchema = z.object({
  purpose: z.enum(['wappi', 'voice', 'email']),
  granted: z.boolean(),
});
export type Consent = z.infer<typeof consentSchema>;
export const consentsSchema = z.array(consentSchema);

export const outboundSchema = z.array(
  z.object({
    created_at: z.iso.datetime({ offset: true }),
    party: z.string(),
    purpose: z.string(),
    data: z.array(z.string()),
    detail: z.string().nullable(),
  }),
);
export type Outbound = z.infer<typeof outboundSchema>;

export const membersSchema = z.array(
  z.object({
    user_id: z.string(),
    name: z.string().nullable(),
    email: z.string().nullable(),
    role: z.enum(['owner', 'member']),
    detail: z.enum(['full', 'daily']),
  }),
);

// "Export my data": the fields the backend answers with today, like the web's fetchMyData.
export const exportProfileSchema = z.object({
  id: z.string(),
  email: z.string(),
  full_name: z.string().nullable(),
  is_active: z.boolean(),
  roles: z.array(z.string()),
});
export const exportPreferencesSchema = z.object({
  notify_anomaly: z.boolean(),
  notify_tier: z.boolean(),
  weekly_summary: z.boolean(),
});
export const exportConsentsSchema = z.array(
  consentSchema.extend({
    version: z.string().nullable(),
    at: z.iso.datetime({ offset: true, local: true }).nullable(),
    current_version: z.string(),
  }),
);
export const exportHomeSchema = z.object({
  id: z.string(),
  name: z.string(),
  home_type: z.string().nullable(),
  floor_area_m2: z.union([z.string(), z.number()]).nullable(),
  occupants: z.number().int().nullable(),
  billing_cycle_day: z.number().int(),
  province_code: z.string().nullable(),
  role: z.enum(['owner', 'member', 'viewer']),
  detail: z.enum(['full', 'daily']),
  ai_detail: aiDetailSchema.nullable(),
  ai_detail_effective: aiDetailSchema,
});

// Asia/Ho_Chi_Minh has no DST.
const ICT = 7 * 3_600_000;

// One line per local day, receiver, kinds of data and detail, with how many calls: newest first, as they came.
export function groupOutbound(rows: Outbound) {
  const groups = new Map<
    string,
    { day: string; party: string; data: string[]; detail: string | null; count: number }
  >();
  for (const { created_at, party, data, detail } of rows) {
    const day = new Date(Date.parse(created_at) + ICT).toISOString().slice(0, 10);
    const key = JSON.stringify([day, party, data, detail]);
    const group = groups.get(key);
    if (group) group.count++;
    else groups.set(key, { day, party, data, detail, count: 1 });
  }
  return [...groups.values()];
}
