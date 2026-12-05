import { disclosureSchema, privacySchema } from './schemas';

export const privacy = privacySchema.parse({
  voice: false,
  wappiLevel: 'hourly',
  kept: [
    { level: 'raw', keepDays: 30, oldest: '2026-11-05' },
    { level: '1m', keepDays: 90, oldest: '2026-09-06' },
    { level: '1h', keepDays: 730, oldest: '2026-03-01' },
    { level: '1d', keepDays: null, oldest: '2026-03-01' },
  ],
});

// Offsets are +07:00, so the first ten characters are the day in Vietnam.
export const disclosures = disclosureSchema.array().parse([
  {
    id: '1',
    at: '2026-12-05T18:20:00+07:00',
    recipient: 'OpenRouter',
    kind: 'question',
    level: 'hourly',
  },
  { id: '2', at: '2026-12-05T07:00:00+07:00', recipient: 'SMTP', kind: 'mail', level: null },
  {
    id: '3',
    at: '2026-12-02T20:10:00+07:00',
    recipient: 'AstralX',
    kind: 'speech',
    level: 'daily',
  },
]);
