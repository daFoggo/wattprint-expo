import type { UseQueryResult } from '@tanstack/react-query';

import { EmptyState } from '@/components/states/empty-state';
import { QueryState } from '@/components/states/query-state';
import type { Home } from '@/features/household/schemas';

/** What stands in for a stats sub-screen while there is no home to read for, else null. */
export function homeGuard(home: UseQueryResult<Home | null>, noHome: string) {
  if (home.data === null) return <EmptyState title={noHome} />;
  if (!home.data && (home.isError || home.fetchStatus === 'paused')) {
    return <QueryState query={home} skeleton={null} />;
  }
  return null;
}
