import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { ErrorState } from '@/components/states/error-state';
import { OfflineState } from '@/components/states/offline-state';

export function QueryState({
  query,
  skeleton,
  className,
}: {
  query: Pick<UseQueryResult, 'isError' | 'error' | 'refetch' | 'fetchStatus'>;
  /** Shaped like the content still to come; null where that content already shows. */
  skeleton: ReactNode;
  className?: string;
}) {
  if (query.isError) {
    return (
      <ErrorState className={className} error={query.error} onRetry={() => void query.refetch()} />
    );
  }
  if (query.fetchStatus === 'paused') return <OfflineState className={className} />;
  return skeleton;
}
