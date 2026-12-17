/** A proposal as the backend sends it (`action_proposal` event, `reply.actions[]`). */
export const id = '0198a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b';
export const rawAction = {
  id,
  kind: 'create_watch',
  tier: 2,
  status: 'proposed',
  args: { metric: 'bill_vnd', threshold: 1000000 },
  args_hash: 'abc',
  preview: {
    title: 'Set an alert',
    label: 'Bill',
    device: null,
    before: null,
    after: 'Bill > 1,000,000 ₫',
    value_now: 800000,
    value_now_text: '800,000 ₫',
    extra: 1,
  },
  expires_at: '2026-12-18T10:10:00+07:00',
  updated_at: null,
  result: null,
  target: { key: 'alerts', params: {} },
  undo: null,
  provenance: { lang: 'en' },
  error: null,
};
