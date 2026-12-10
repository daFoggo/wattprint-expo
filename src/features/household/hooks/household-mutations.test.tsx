import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { acceptInvite, viewDemoHome } from '@/features/household/api';
import { householdKeys } from '@/features/household/queries';
import type { Home } from '@/features/household/schemas';

import { useAcceptInvite } from './use-accept-invite';
import { useViewDemoHome } from './use-view-demo-home';

jest.mock('@/features/household/api', () => ({
  acceptInvite: jest.fn(),
  viewDemoHome: jest.fn(),
}));

const mockAccept = acceptInvite as jest.Mock;
const mockViewDemo = viewDemoHome as jest.Mock;

const sampleHome: Home = {
  id: 'h1',
  name: 'Nhà Cầu Giấy',
  role: 'member',
  detail: 'daily',
  isDemo: false,
  province: '01',
  profile: { type: 'house', area: 80, occupants: 3, billingDay: 15 },
};

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: {
      mutations: { retry: false, gcTime: Infinity },
      queries: { retry: false, gcTime: Infinity },
    },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
}

beforeEach(() => jest.clearAllMocks());

describe('useAcceptInvite', () => {
  it('accepts an invite and updates the cached home query', async () => {
    mockAccept.mockResolvedValue(sampleHome);
    const { client, wrapper } = createWrapper();
    const invalidateSpy = jest.spyOn(client, 'invalidateQueries');
    const { result } = await renderHook(() => useAcceptInvite(), { wrapper });

    await act(() => result.current.mutateAsync('ABC123'));

    expect(mockAccept).toHaveBeenCalledWith('ABC123');
    expect(client.getQueryData(householdKeys.home)).toEqual(sampleHome);
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: householdKeys.home });
  });
});

describe('useViewDemoHome', () => {
  it('opens a demo home for a signed-in user and updates the cached home query', async () => {
    const demoHome: Home = { ...sampleHome, role: 'viewer', isDemo: true };
    mockViewDemo.mockResolvedValue(demoHome);
    const { client, wrapper } = createWrapper();
    const invalidateSpy = jest.spyOn(client, 'invalidateQueries');
    const { result } = await renderHook(() => useViewDemoHome(), { wrapper });

    await act(() => result.current.mutateAsync('house-2'));

    expect(mockViewDemo).toHaveBeenCalledWith('house-2');
    expect(client.getQueryData(householdKeys.home)).toEqual(demoHome);
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: householdKeys.home });
  });
});

describe('entering a new home', () => {
  it.each([
    [
      'accepting an invite',
      () => useAcceptInvite(),
      (r: { mutateAsync: (k: string) => Promise<unknown> }) => r.mutateAsync('ABC123'),
      mockAccept,
    ],
    [
      'viewing a demo home',
      () => useViewDemoHome(),
      (r: { mutateAsync: (k: string) => Promise<unknown> }) => r.mutateAsync('house-2'),
      mockViewDemo,
    ],
  ])('drops the previous home data after %s', async (_name, hook, run, mock) => {
    mock.mockResolvedValue(sampleHome);
    const { client, wrapper } = createWrapper();
    client.setQueryData(['billing', 'current'], { total: 1 });
    client.setQueryData(['privacy', 'consents'], [{ purpose: 'wappi' }]);
    const { result } = await renderHook(hook, { wrapper });

    await act(() => run(result.current));

    expect(client.getQueryData(['billing', 'current'])).toBeUndefined();
    expect(client.getQueryData(['privacy', 'consents'])).toBeUndefined();
    expect(client.getQueryData(householdKeys.home)).toEqual(sampleHome);
  });
});
