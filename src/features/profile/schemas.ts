import { z } from 'zod';

import { userSchema } from '@/lib/auth-service';

export const meSchema = userSchema;
export type Me = z.output<typeof meSchema>;

export const userReadSchema = z.object({
  id: z.uuid(),
  email: z.string(),
  full_name: z.string().nullable(),
  is_active: z.boolean(),
});
export type UserRead = z.output<typeof userReadSchema>;

// Password and email changes end the other sessions; false means Keycloak did not confirm it.
export const passwordChangeResultSchema = z.object({ sessions_revoked: z.boolean() });
export const emailChangeResultSchema = userReadSchema.extend({ sessions_revoked: z.boolean() });

export const accountSchema = z.object({
  email: z.string(),
  email_verified: z.boolean(),
  full_name: z.string().nullable(),
  has_password: z.boolean(),
  totp_enabled: z.boolean(),
  google_linked: z.boolean(),
});
export type Account = z.output<typeof accountSchema>;

export const sessionSchema = z.object({
  id: z.string(),
  ip: z.string(),
  started: z.string(),
  last_access: z.string(),
  clients: z.array(z.string()),
  current: z.boolean(),
});
export type AccountSession = z.output<typeof sessionSchema>;

export const sessionsSchema = z.array(sessionSchema);

export const stepUpPurposeSchema = z.enum([
  'password',
  'email',
  'unlink_google',
  'totp_off',
  'delete',
]);
export type StepUpPurpose = z.output<typeof stepUpPurposeSchema>;

export const stepUpTokenSchema = z.object({
  token: z.string(),
  expires_in: z.literal(300),
});
export type StepUpToken = z.output<typeof stepUpTokenSchema>;

export const deleteResultSchema = z.union([z.undefined(), z.object({ saga_id: z.string() })]);

export const nameInputSchema = z.string().trim().min(1).max(255);
export const emailInputSchema = z.string().trim().max(320).pipe(z.email());
export const codeInputSchema = z.string().regex(/^\d{6}$/);
export const passwordInputSchema = z.string().min(1).max(256);
