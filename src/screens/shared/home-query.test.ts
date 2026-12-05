import { QueryClient } from '@tanstack/react-query';

import { homeQuery } from '@/features/household/queries';

test('a picked home is not replaced by a refetch once it is old', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  const picked = { id: 'picked' };
  client.setQueryData(homeQuery().queryKey, picked as never, { updatedAt: 0 });
  await expect(client.query(homeQuery())).resolves.toBe(picked);
  client.clear();
});
