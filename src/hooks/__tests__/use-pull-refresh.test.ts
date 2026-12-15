import { onlineManager } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';

import { usePullRefresh } from '@/hooks/use-pull-refresh';

function deferred<T = void>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

test('starts idle so background refetches never show the pull spinner', async () => {
  const refetch = jest.fn(() => Promise.resolve({ isError: false }));
  const { result } = await renderHook(() => usePullRefresh(refetch));

  expect(result.current.refreshing).toBe(false);
  expect(refetch).not.toHaveBeenCalled();
});

test('shows the spinner while a single pull refetch runs and clears it on settle', async () => {
  const gate = deferred();
  const refetch = jest.fn(() => gate.promise);
  const { result } = await renderHook(() => usePullRefresh(refetch));

  await act(async () => {
    result.current.onRefresh();
  });
  expect(result.current.refreshing).toBe(true);
  expect(refetch).toHaveBeenCalledTimes(1);

  await act(async () => {
    gate.resolve();
    await gate.promise;
  });
  expect(result.current.refreshing).toBe(false);
});

test('awaits all refetches in a list and ignores overlapping pulls while in flight', async () => {
  const first = deferred();
  const second = deferred();
  const refetchA = jest.fn(() => first.promise);
  const refetchB = jest.fn(() => second.promise);
  const { result } = await renderHook(() => usePullRefresh([refetchA, refetchB]));

  await act(async () => {
    result.current.onRefresh();
    result.current.onRefresh();
  });
  expect(refetchA).toHaveBeenCalledTimes(1);
  expect(refetchB).toHaveBeenCalledTimes(1);
  expect(result.current.refreshing).toBe(true);

  await act(async () => {
    first.resolve();
    await first.promise;
  });
  expect(result.current.refreshing).toBe(true);

  await act(async () => {
    second.resolve();
    await second.promise;
  });
  expect(result.current.refreshing).toBe(false);
});

test('reports rejected refetches once through onError and clears refreshing', async () => {
  const boom = new Error('network down');
  const onError = jest.fn();
  const { result } = await renderHook(() =>
    usePullRefresh([() => Promise.reject(boom), () => Promise.reject(new Error('second'))], {
      onError,
    }),
  );

  await act(async () => {
    result.current.onRefresh();
    await Promise.resolve();
  });

  expect(result.current.refreshing).toBe(false);
  expect(onError).toHaveBeenCalledTimes(1);
  expect(onError).toHaveBeenCalledWith(boom);
});

test('detects TanStack Query refetch results that resolve with isError true', async () => {
  const apiErr = new Error('503');
  const onError = jest.fn();
  const { result } = await renderHook(() =>
    usePullRefresh(
      [
        () => Promise.resolve({ isError: false }),
        () => Promise.resolve({ isError: true, error: apiErr }),
      ],
      { onError },
    ),
  );

  await act(async () => {
    result.current.onRefresh();
    await Promise.resolve();
  });

  expect(result.current.refreshing).toBe(false);
  expect(onError).toHaveBeenCalledTimes(1);
  expect(onError).toHaveBeenCalledWith(apiErr);
});

test('is a no-op when given an empty list of refetches', async () => {
  const { result } = await renderHook(() => usePullRefresh([]));

  await act(async () => {
    result.current.onRefresh();
  });

  expect(result.current.refreshing).toBe(false);
});

test('does not report errors after unmount', async () => {
  const gate = deferred();
  const onError = jest.fn();
  const { result, unmount } = await renderHook(() =>
    usePullRefresh(() => gate.promise, { onError }),
  );

  await act(async () => {
    result.current.onRefresh();
  });
  await unmount();
  await act(async () => {
    gate.reject(new Error('late'));
    await gate.promise.catch(() => {});
  });

  expect(onError).not.toHaveBeenCalled();
});

test('offline: reports once, runs no refetch and shows no spinner', async () => {
  onlineManager.setOnline(false);
  const refetch = jest.fn(() => Promise.resolve());
  const onError = jest.fn();
  const { result } = await renderHook(() => usePullRefresh(refetch, { onError }));

  await act(async () => {
    result.current.onRefresh();
  });

  expect(result.current.refreshing).toBe(false);
  expect(refetch).not.toHaveBeenCalled();
  expect(onError).toHaveBeenCalledTimes(1);
  onlineManager.setOnline(true);
});

test('going offline mid-pull stops the spinner and reports once', async () => {
  const gate = deferred();
  const onError = jest.fn();
  const { result } = await renderHook(() => usePullRefresh(() => gate.promise, { onError }));

  await act(async () => {
    result.current.onRefresh();
  });
  await act(async () => {
    onlineManager.setOnline(false);
  });
  expect(result.current.refreshing).toBe(false);

  await act(async () => {
    gate.reject(new Error('later'));
  });
  expect(onError).toHaveBeenCalledTimes(1);
  onlineManager.setOnline(true);
});

test('unsubscribes from onlineManager when unmounted mid-pull', async () => {
  const gate = deferred();
  const unsubscribe = jest.fn();
  const spy = jest.spyOn(onlineManager, 'subscribe').mockReturnValue(unsubscribe);
  try {
    const { result, unmount } = await renderHook(() => usePullRefresh(() => gate.promise));
    await act(async () => {
      result.current.onRefresh();
    });
    expect(unsubscribe).not.toHaveBeenCalled();

    await unmount();
    expect(unsubscribe).toHaveBeenCalledTimes(1);
  } finally {
    spy.mockRestore();
  }
});
