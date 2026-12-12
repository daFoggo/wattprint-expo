import { act, renderHook } from '@testing-library/react-native';

import { useVietnamDay } from './use-billing-day';

jest.mock('@/lib/session', () => ({ apiClient: { request: jest.fn() } }));

test('updates the Vietnam calendar day while the screen remains mounted', async () => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2026-12-14T16:59:59.000Z'));
  try {
    const { result, unmount } = await renderHook(() => useVietnamDay());
    expect(result.current).toBe('2026-12-14');
    await act(async () => {
      await jest.advanceTimersByTimeAsync(1000);
    });
    expect(result.current).toBe('2026-12-15');
    await unmount();
  } finally {
    jest.useRealTimers();
  }
});
