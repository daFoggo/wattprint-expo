import { aiHomeSchema, outboundSchema, privacySchema } from '@/features/privacy/schemas';

const at = '2026-12-01T00:00:00Z';

test('reads the backend privacy shape', () => {
  const raw = {
    levels: [{ level: 'raw', keep_days: 30, oldest: '2026-11-01' }],
    erased_before: null,
    can_erase: true,
  };
  expect(privacySchema.parse(raw)).toEqual({
    levels: [{ level: 'raw', keepDays: 30, oldest: '2026-11-01' }],
    erasedBefore: null,
    canErase: true,
  });
});

test('reads the backend AI detail and outbound shapes', () => {
  expect(aiHomeSchema.parse({ ai_detail_effective: 'daily' })).toEqual({
    aiDetailEffective: 'daily',
  });
  const row = { party: 'p', purpose: 'wappi', data: ['kwh'], detail: null };
  expect(outboundSchema.parse([{ ...row, created_at: at }])).toEqual([{ ...row, createdAt: at }]);
});
