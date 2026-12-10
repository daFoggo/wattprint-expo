import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { fetchProvinces, updateHome } from '@/features/household/api';
import { householdKeys } from '@/features/household/queries';
import type { Home } from '@/features/household/schemas';
import '@/i18n';
import { useSnackbarStore } from '@/stores/snackbar-store';

import { HomeEditSheet } from './home-edit-sheet';

jest.mock('@/features/household/api', () => ({
  fetchProvinces: jest.fn(),
  updateHome: jest.fn(),
}));

const fetchProvincesMock = fetchProvinces as jest.Mock;
const updateHomeMock = updateHome as jest.Mock;

const sampleHome: Home = {
  id: 'h1',
  name: 'Nhà Cầu Giấy',
  role: 'owner',
  detail: 'hourly',
  isDemo: false,
  province: '01',
  profile: { type: 'apartment', area: 75, occupants: 3, billingDay: 5 },
};

async function renderWithProviders(ui: ReactNode, client?: QueryClient) {
  const queryClient =
    client ??
    new QueryClient({
      defaultOptions: {
        queries: { retry: false, gcTime: Infinity },
        mutations: { retry: false, gcTime: Infinity },
      },
    });
  queryClient.setQueryData(householdKeys.provinces, [
    { code: '01', name: 'Hà Nội' },
    { code: '79', name: 'TP.HCM' },
  ]);
  const result = await render(
    <QueryClientProvider client={queryClient}>
      <GluestackUIProvider>{ui}</GluestackUIProvider>
    </QueryClientProvider>,
  );
  return { queryClient, result };
}

beforeEach(() => {
  jest.clearAllMocks();
  useSnackbarStore.getState().hide();
  fetchProvincesMock.mockResolvedValue([
    { code: '01', name: 'Hà Nội' },
    { code: '79', name: 'TP.HCM' },
  ]);
});

afterEach(() => useSnackbarStore.getState().hide());

test('confirm button is hidden until dirty and valid, then patches home on confirm', async () => {
  const onClose = jest.fn();
  updateHomeMock.mockResolvedValue({ ...sampleHome, name: 'Nhà Tây Hồ' });

  const { queryClient } = await renderWithProviders(
    <HomeEditSheet open home={sampleHome} onClose={onClose} />,
  );
  const invalidateSpy = jest.spyOn(queryClient, 'invalidateQueries');

  // Not dirty yet -> no confirm button
  expect(screen.queryByRole('button', { name: /Save changes|Lưu thay đổi/i })).toBeNull();

  // Clear name -> invalid, still no confirm button
  const nameInput = await screen.findByDisplayValue('Nhà Cầu Giấy');
  await fireEvent.changeText(nameInput, '   ');
  expect(screen.queryByRole('button', { name: /Save changes|Lưu thay đổi/i })).toBeNull();

  // Type valid new name -> dirty and valid -> confirm button appears
  await fireEvent.changeText(nameInput, 'Nhà Tây Hồ');
  const saveBtn = await screen.findByRole('button', { name: /Save changes|Lưu thay đổi/i });
  await fireEvent.press(saveBtn);

  await waitFor(() => {
    expect(updateHomeMock).toHaveBeenCalledWith({ name: 'Nhà Tây Hồ' });
  });
  expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: householdKeys.home });
  expect(onClose).toHaveBeenCalledTimes(1);
  expect(useSnackbarStore.getState().message).toBeTruthy();
});
