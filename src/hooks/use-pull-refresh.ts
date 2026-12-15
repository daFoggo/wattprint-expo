import { onlineManager } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';

import { NetworkError } from '@/lib/errors';

export type PullRefreshTask = () => Promise<unknown>;

export type UsePullRefreshOptions = {
  /** Called once per pull if a refetch rejects or resolves `{ isError: true }`, or the app is offline. */
  onError?: (error: unknown) => void;
};

export type UsePullRefreshResult = {
  refreshing: boolean;
  onRefresh: () => void;
};

function isErrorResult(value: unknown): value is { isError: true; error?: unknown } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'isError' in value &&
    (value as { isError: unknown }).isError === true
  );
}

function firstFailure(
  results: PromiseSettledResult<unknown>[],
): { failed: true; error: unknown } | { failed: false } {
  for (const result of results) {
    if (result.status === 'rejected') {
      return { failed: true, error: result.reason };
    }
    if (isErrorResult(result.value)) {
      return { failed: true, error: result.value.error ?? new Error('Refresh failed') };
    }
  }
  return { failed: false };
}

/**
 * RefreshControl state around one or more query refetches.
 * Keeps `refreshing` tied strictly to user-initiated pulls, never background refetches.
 */
export function usePullRefresh(
  refetches: PullRefreshTask | readonly PullRefreshTask[],
  options?: UsePullRefreshOptions,
): UsePullRefreshResult {
  const [refreshing, setRefreshing] = useState(false);
  const inFlightRef = useRef(false);
  const mountedRef = useRef(true);
  const unsubscribeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      unsubscribeRef.current?.();
      unsubscribeRef.current = null;
    };
  }, []);

  const onRefresh = () => {
    const tasks = typeof refetches === 'function' ? [refetches] : refetches;
    if (inFlightRef.current || tasks.length === 0) return;
    // Offline, TanStack pauses the refetch until the network returns: the spinner would never stop.
    if (!onlineManager.isOnline()) {
      options?.onError?.(new NetworkError('Offline'));
      return;
    }

    inFlightRef.current = true;
    setRefreshing(true);

    let done = false;
    const finish = (failure: ReturnType<typeof firstFailure>) => {
      if (done) return;
      done = true;
      unsubscribeRef.current?.();
      unsubscribeRef.current = null;
      inFlightRef.current = false;
      if (!mountedRef.current) return;
      setRefreshing(false);
      if (failure.failed) options?.onError?.(failure.error);
    };
    // A network drop mid-pull pauses the retry, and the refetch would not settle.
    unsubscribeRef.current = onlineManager.subscribe((online) => {
      if (!online) finish({ failed: true, error: new NetworkError('Offline') });
    });

    void Promise.allSettled(tasks.map((task) => Promise.resolve().then(task))).then((results) =>
      finish(firstFailure(results)),
    );
  };

  return { refreshing, onRefresh };
}
