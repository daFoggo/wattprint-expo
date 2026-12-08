import { OverlayProvider } from '@gluestack-ui/core/overlay/creator';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';

import { useSignOut } from '@/features/auth/hooks/use-sign-out';
import { fetchDemoHomes } from '@/features/household/api';
import { useAcceptInvite } from '@/features/household/hooks/use-accept-invite';
import { useViewDemoHome } from '@/features/household/hooks/use-view-demo-home';
import { profileKeys } from '@/features/profile/queries';
import { i18n } from '@/i18n';
import { ApiError } from '@/lib/errors';

import { NoHome } from './index';

jest.mock('expo-router', () => ({ useRouter: jest.fn() }));
jest.mock('@/features/profile/queries', () => ({ profileKeys: { me: ['profile', 'me'] } }));
jest.mock('@/features/auth/hooks/use-sign-out', () => ({ useSignOut: jest.fn() }));
jest.mock('@/features/household/api', () => ({ fetchDemoHomes: jest.fn() }));
jest.mock('@/features/household/hooks/use-accept-invite', () => ({ useAcceptInvite: jest.fn() }));
jest.mock('@/features/household/hooks/use-view-demo-home', () => ({ useViewDemoHome: jest.fn() }));

const mockUseRouter = useRouter as jest.Mock;
const mockUseSignOut = useSignOut as jest.Mock;
const mockFetchDemoHomes = fetchDemoHomes as jest.Mock;
const mockUseAcceptInvite = useAcceptInvite as jest.Mock;
const mockUseViewDemoHome = useViewDemoHome as jest.Mock;

function makeMutation(overrides: Record<string, unknown> = {}) {
  return {
    mutate: jest.fn(),
    mutateAsync: jest.fn(),
    isPending: false,
    isError: false,
    error: null,
    reset: jest.fn(),
    ...overrides,
  };
}

function renderScreen(ui: ReactNode, client?: QueryClient) {
  const qc = client ?? new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <OverlayProvider>
      <QueryClientProvider client={qc}>{ui}</QueryClientProvider>
    </OverlayProvider>,
  );
}

const replace = jest.fn();

beforeEach(async () => {
  jest.clearAllMocks();
  await i18n.changeLanguage('vi');
  mockUseRouter.mockReturnValue({ replace });
  mockUseSignOut.mockReturnValue(makeMutation());
  mockUseAcceptInvite.mockReturnValue(makeMutation());
  mockUseViewDemoHome.mockReturnValue(makeMutation());
  mockFetchDemoHomes.mockResolvedValue([]);
});

describe('NoHome', () => {
  it('trims invite code " abc " and sends "abc", then invalidates me and navigates to tabs', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const invalidateSpy = jest.spyOn(client, 'invalidateQueries');
    const accept = makeMutation({ mutateAsync: jest.fn().mockResolvedValue({ id: 'h1' }) });
    mockUseAcceptInvite.mockReturnValue(accept);

    await renderScreen(<NoHome />, client);

    const input = screen.getByLabelText('Mã mời');
    expect(input.props.autoCapitalize).toBe('characters');
    await fireEvent.changeText(input, ' abc ');
    await fireEvent.press(screen.getByRole('button', { name: 'Vào nhà' }));

    await waitFor(() => expect(accept.mutateAsync).toHaveBeenCalledWith('abc'));
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: profileKeys.me });
    expect(replace).toHaveBeenCalledWith('/');
  });

  it('blocks empty and 33-char invite codes with inline messages and makes no request', async () => {
    const accept = makeMutation();
    mockUseAcceptInvite.mockReturnValue(accept);

    await renderScreen(<NoHome />);

    await fireEvent.press(screen.getByRole('button', { name: 'Vào nhà' }));
    expect(await screen.findByText('Nhập mã mời để tiếp tục.')).toBeTruthy();
    expect(accept.mutateAsync).not.toHaveBeenCalled();

    await fireEvent.changeText(screen.getByLabelText('Mã mời'), 'A'.repeat(33));
    await fireEvent.press(screen.getByRole('button', { name: 'Vào nhà' }));
    expect(await screen.findByText('Mã mời tối đa 32 ký tự.')).toBeTruthy();
    expect(accept.mutateAsync).not.toHaveBeenCalled();
  });

  it('maps already_has_home server error to inline text', async () => {
    const accept = makeMutation({
      mutateAsync: jest
        .fn()
        .mockRejectedValue(new ApiError(409, 'Already member', { code: 'already_has_home' })),
    });
    mockUseAcceptInvite.mockReturnValue(accept);

    await renderScreen(<NoHome />);
    await fireEvent.changeText(screen.getByLabelText('Mã mời'), 'CODE123');
    await fireEvent.press(screen.getByRole('button', { name: 'Vào nhà' }));

    expect(await screen.findByText('Bạn đã thuộc một nhà.')).toBeTruthy();
  });

  it('opens demo homes sheet and views a demo home on selection', async () => {
    const viewDemo = makeMutation({ mutateAsync: jest.fn().mockResolvedValue({ id: 'demo1' }) });
    mockUseViewDemoHome.mockReturnValue(viewDemo);
    mockFetchDemoHomes.mockResolvedValue([
      { key: 'cg', house: 2, name: 'Nhà Cầu Giấy', devices: [] },
    ]);

    await renderScreen(<NoHome />);
    await fireEvent.press(screen.getByRole('button', { name: 'Xem nhà mẫu' }));

    const row = await screen.findByRole('button', { name: /Nhà Cầu Giấy/ });
    await fireEvent.press(row);

    await waitFor(() => expect(viewDemo.mutateAsync).toHaveBeenCalledWith('cg'));
    expect(replace).toHaveBeenCalledWith('/');
  });

  it('calls sign-out when Đăng xuất is pressed', async () => {
    const signOut = makeMutation();
    mockUseSignOut.mockReturnValue(signOut);

    await renderScreen(<NoHome />);
    await fireEvent.press(screen.getByRole('button', { name: 'Đăng xuất' }));

    expect(signOut.mutate).toHaveBeenCalledTimes(1);
  });
});
