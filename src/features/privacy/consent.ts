import type { Consent } from './schemas';

export const hasWappiConsent = (consents: Consent[] | undefined) =>
  consents?.some((consent) => consent.purpose === 'wappi' && consent.granted) ?? false;
