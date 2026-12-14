import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { ErrorState } from '@/components/states/error-state';
import { OfflineState } from '@/components/states/offline-state';

export function SettingsQueryState({
  query,
  skeleton,
}: {
  query: Pick<UseQueryResult, 'isError' | 'error' | 'refetch' | 'fetchStatus'>;
  /** Shaped like the content still to come; null where that content already shows. */
  skeleton: ReactNode;
}) {
  if (query.isError) {
    return (
      <ErrorState className="flex-none" error={query.error} onRetry={() => void query.refetch()} />
    );
  }
  if (query.fetchStatus === 'paused') return <OfflineState className="flex-none" />;
  return skeleton;
}
