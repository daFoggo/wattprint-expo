// Same rule as the web dashboard (GUEST_EMAIL_DOMAIN): the account service gives every demo guest this domain.
const GUEST_EMAIL_DOMAIN = 'guest.wattprint.local';

export const isGuestEmail = (email: string | null | undefined) =>
  !!email?.endsWith(`@${GUEST_EMAIL_DOMAIN}`);
