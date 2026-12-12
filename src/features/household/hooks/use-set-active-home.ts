import { useQueryClient } from '@tanstack/react-query';

import { householdKeys, resetHomeQueries } from '@/features/household/queries';
import type { Home } from '@/features/household/schemas';

export function useSetActiveHome() {
  const client = useQueryClient();
  return (home: Home | null) => {
    void client.cancelQueries({ queryKey: householdKeys.home, exact: true });
    client.setQueryData<Home | null>(householdKeys.home, home);
    // Every other key is implicitly the previous home's (the server resolves /homes/current): reset them.
    resetHomeQueries(client);
  };
}
