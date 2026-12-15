import { conversationRows, historyGroups } from '@/features/copilot/chat/history';

const at = (iso: string) => Date.parse(iso);
const chat = (id: string, updated: string, pinned = false) => ({
  id,
  title: id,
  pinned,
  updatedAt: at(updated),
});

test('groups pinned first, then by Vietnam day age, then by month', () => {
  // 12/12 08:00 ICT.
  const now = at('2026-12-12T01:00:00Z');
  const groups = historyGroups(
    [
      chat('old', '2026-10-03T05:00:00Z'),
      chat('yesterday-late', '2026-12-11T16:30:00Z'), // 23:30 ICT on 11/12
      chat('today-early', '2026-12-11T17:30:00Z'), // 00:30 ICT on 12/12
      chat('pinned', '2025-01-01T00:00:00Z', true),
      chat('week', '2026-12-08T00:00:00Z'),
      chat('month', '2026-11-20T00:00:00Z'),
    ],
    now,
  );
  expect(groups.map(([group, rows]) => [group, rows.map((row) => row.id)])).toEqual([
    ['pinned', ['pinned']],
    ['today', ['today-early']],
    ['yesterday', ['yesterday-late']],
    ['week', ['week']],
    ['month', ['month']],
    ['2026-10', ['old']],
  ]);
});

test('searches Vietnamese titles without accents and omits pending deletions', () => {
  const now = Date.UTC(2026, 11, 15);
  const bill = { id: '1', title: 'Tiền Điện', pinned: false, updatedAt: now };
  const hidden = { ...bill, id: '2' };
  const untitled = { ...bill, id: '3', title: '' };
  expect(
    conversationRows(
      [bill, hidden, untitled],
      new Set(['2']),
      '  dien ',
      'Chưa đặt tên',
      now,
      'vi',
      (group) => group,
    ),
  ).toEqual([{ header: 'today' }, bill]);
});
