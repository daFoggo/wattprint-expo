import type { Member } from '@/features/household/schemas';

// A household is a few people: a search field under this many would only be in the way (same as the web).
export const SEARCH_MEMBERS_FROM = 8;

export function filterMembers(members: readonly Member[], query: string): Member[] {
  const needle = query.trim().toLocaleLowerCase();
  if (!needle) return [...members];
  return members.filter((m) => `${m.name} ${m.email ?? ''}`.toLocaleLowerCase().includes(needle));
}
