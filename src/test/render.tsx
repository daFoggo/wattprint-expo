import { QueryClient, QueryClientProvider, type QueryObserverOptions } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';
import type { ReactElement } from 'react';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';

/** No retries, and no garbage-collection timers that would keep a Jest worker alive. */
export const createTestQueryClient = (queries?: Pick<QueryObserverOptions, 'staleTime'>) =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity, ...queries },
      mutations: { retry: false, gcTime: Infinity },
    },
  });

/** Renders with the query client and the overlay portal that sheets need; `rerender` keeps both. */
export const renderWithProviders = (ui: ReactElement, client = createTestQueryClient()) =>
  render(ui, {
    wrapper: ({ children }) => (
      <QueryClientProvider client={client}>
        <GluestackUIProvider>{children}</GluestackUIProvider>
      </QueryClientProvider>
    ),
  });

/** An idle `useMutation` result for tests that mock a mutation hook. */
export const makeMutation = (overrides: Record<string, unknown> = {}) => ({
  mutate: jest.fn(),
  mutateAsync: jest.fn(),
  isPending: false,
  isSuccess: false,
  isError: false,
  error: null,
  variables: undefined,
  reset: jest.fn(),
  ...overrides,
});
