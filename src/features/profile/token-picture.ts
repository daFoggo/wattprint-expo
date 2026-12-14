import { decodeJwtPayload } from '@/lib/auth/jwt';

/** The account photo Keycloak puts in the access token (a Google sign-in); https only. */
export function pictureFrom(token: string | null | undefined): string | null {
  const picture = decodeJwtPayload(token)?.picture;
  return typeof picture === 'string' && picture.startsWith('https://') ? picture : null;
}
