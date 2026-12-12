/** The account photo Keycloak puts in the access token (a Google sign-in); https only. */
export function pictureFrom(token: string | null | undefined): string | null {
  try {
    const payload = token!.split('.')[1]!.replace(/-/g, '+').replace(/_/g, '/');
    const { picture } = JSON.parse(atob(payload)) as { picture?: unknown };
    return typeof picture === 'string' && picture.startsWith('https://') ? picture : null;
  } catch {
    return null;
  }
}
