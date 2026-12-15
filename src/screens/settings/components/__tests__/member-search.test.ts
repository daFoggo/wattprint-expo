import type { Member } from '@/features/household/schemas';
import { filterMembers } from '@/screens/settings/components/member-search';

const member = (id: string, name: string, email: string | null): Member => ({
  id,
  name,
  email,
  role: 'member',
  detail: 'daily',
});
const list = [member('1', 'Trần Bình', 'binh@example.test'), member('2', 'An', null)];

test('matches name or email, ignoring case and spaces around the query', () => {
  expect(filterMembers(list, '  BÌNH ').map((m) => m.id)).toEqual(['1']);
  expect(filterMembers(list, 'example').map((m) => m.id)).toEqual(['1']);
  expect(filterMembers(list, 'an').map((m) => m.id)).toEqual(['2']);
});

test('an empty query keeps everyone', () => {
  expect(filterMembers(list, ' ')).toHaveLength(2);
});
