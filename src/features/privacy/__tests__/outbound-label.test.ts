import type { TFunction } from 'i18next';

import { outboundLabel } from '@/features/privacy/outbound-label';

const t = ((key: string) => key) as unknown as TFunction;

test('names an unknown receiver as a former one and shows an unknown kind as sent', () => {
  expect(outboundLabel('parties', 'smtp', t)).toBe('wappi.sent.parties.smtp');
  expect(outboundLabel('parties', 'toString', t)).toBe('wappi.sent.parties.former');
  expect(outboundLabel('kinds', 'tool results', t)).toBe('wappi.sent.kinds.toolResults');
  expect(outboundLabel('kinds', 'new kind', t)).toBe('new kind');
});
