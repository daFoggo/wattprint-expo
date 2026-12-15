import type { ReactNode } from 'react';

import { ErrorState } from '@/components/states/error-state';
import { OfflineState } from '@/components/states/offline-state';

export type QueryLike = {
  isError: boolean;
  error?: unknown;
  fetchStatus?: 'fetching' | 'paused' | 'idle';
  refetch?: () => unknown;
  data?: unknown;
  dataUpdatedAt?: number;
};

/** A query as a child component reads it, without depending on the query library. */
export type QueryView<T> = QueryLike & { data: T | undefined; refetch: () => unknown };

export function isQueryPending(query: QueryLike): boolean {
  return query.data === undefined && !query.isError && query.fetchStatus !== 'paused';
}

export function QueryState({
  query,
  queries,
  onRetry,
  skeleton,
  className,
}: {
  query?: QueryLike;
  queries?: readonly QueryLike[];
  onRetry?: () => void;
  /** Shaped like the content still to come; null where that content already shows. */
  skeleton: ReactNode;
  className?: string;
}) {
  const list = queries ?? (query ? [query] : []);
  const failed = list.filter((item) => item.isError);
  if (failed.length > 0) {
    const retry =
      onRetry ??
      (() => {
        for (const item of failed) void item.refetch?.();
      });
    return <ErrorState className={className} error={failed[0].error} onRetry={retry} />;
  }
  // Offline only when there is nothing to show: a paused refetch keeps the saved data on screen.
  if (list.some((item) => item.fetchStatus === 'paused' && item.data === undefined)) {
    return <OfflineState className={className} />;
  }
  return skeleton;
}
