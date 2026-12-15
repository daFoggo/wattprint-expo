import { z } from 'zod';

import { userSchema } from '@/lib/auth/service';

export const meSchema = userSchema;
export type Me = z.output<typeof meSchema>;

const userReadRawSchema = z.object({
  id: z.uuid(),
  email: z.string(),
  full_name: z.string().nullable(),
  is_active: z.boolean(),
});

export const userReadSchema = userReadRawSchema.transform(({ full_name, is_active, ...rest }) => ({
  ...rest,
  fullName: full_name,
  isActive: is_active,
}));

// Password and email changes end the other sessions; false means Keycloak did not confirm it.
export const passwordChangeResultSchema = z
  .object({ sessions_revoked: z.boolean() })
  .transform(({ sessions_revoked }) => ({ sessionsRevoked: sessions_revoked }));

export const emailChangeResultSchema = userReadRawSchema
  .extend({ sessions_revoked: z.boolean() })
  .transform(({ full_name, is_active, sessions_revoked, ...rest }) => ({
    ...rest,
    fullName: full_name,
    isActive: is_active,
    sessionsRevoked: sessions_revoked,
  }));

export const accountSchema = z
  .object({
    email: z.string(),
    email_verified: z.boolean(),
    full_name: z.string().nullable(),
    has_password: z.boolean(),
    totp_enabled: z.boolean(),
    google_linked: z.boolean(),
  })
  .transform(
    ({ email_verified, full_name, has_password, totp_enabled, google_linked, ...rest }) => ({
      ...rest,
      emailVerified: email_verified,
      fullName: full_name,
      hasPassword: has_password,
      totpEnabled: totp_enabled,
      googleLinked: google_linked,
    }),
  );
export type Account = z.output<typeof accountSchema>;

const sessionSchema = z
  .object({
    id: z.string(),
    ip: z.string(),
    started: z.string(),
    last_access: z.string(),
    clients: z.array(z.string()),
    current: z.boolean(),
  })
  .transform(({ last_access, ...rest }) => ({ ...rest, lastAccess: last_access }));
export type AccountSession = z.output<typeof sessionSchema>;

export const sessionsSchema = z.array(sessionSchema);

export type StepUpPurpose = 'password' | 'email' | 'unlink_google' | 'totp_off' | 'delete';

export const stepUpTokenSchema = z
  .object({
    token: z.string(),
    expires_in: z.literal(300),
  })
  .transform(({ expires_in, ...rest }) => ({ ...rest, expiresIn: expires_in }));

export const deleteResultSchema = z.union([
  z.undefined(),
  z.object({ saga_id: z.string() }).transform(({ saga_id }) => ({ sagaId: saga_id })),
]);

export const nameInputSchema = z.string().trim().min(1).max(255);
export const codeInputSchema = z.string().regex(/^\d{6}$/);
export const passwordInputSchema = z.string().min(1).max(256);
