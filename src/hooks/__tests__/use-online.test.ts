import { onlineManager } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';

import { useOnline } from '@/hooks/use-online';

afterEach(() => {
  onlineManager.setOnline(true);
});

test('tracks TanStack onlineManager state reactively', async () => {
  onlineManager.setOnline(true);
  const { result, unmount } = await renderHook(() => useOnline());
  expect(result.current).toBe(true);

  await act(async () => {
    onlineManager.setOnline(false);
  });
  expect(result.current).toBe(false);

  await act(async () => {
    onlineManager.setOnline(true);
  });
  expect(result.current).toBe(true);
  await unmount();
});
