import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { fetchProvinces, updateHome } from '@/features/household/api';
import { householdKeys } from '@/features/household/queries';
import type { Home } from '@/features/household/schemas';
import { i18n } from '@/i18n';
import { ApiError } from '@/lib/errors';
import { useSnackbarStore } from '@/stores/snackbar-store';

import { HomeEditSheet } from './home-edit-sheet';

jest.mock('@/features/weather/api', () => ({ fetchWeather: jest.fn() }));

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

test('saves an exact occupant count and clears area', async () => {
  updateHomeMock.mockResolvedValue(sampleHome);
  await renderWithProviders(<HomeEditSheet open home={sampleHome} onClose={jest.fn()} />);
  await fireEvent.changeText(screen.getByDisplayValue('3'), '4');
  await fireEvent.changeText(screen.getByDisplayValue('75'), '');
  await fireEvent.press(screen.getByRole('button', { name: /Save changes|Lưu thay đổi/i }));
  await waitFor(() =>
    expect(updateHomeMock).toHaveBeenCalledWith({ occupants: 4, floor_area_m2: null }),
  );
});

afterEach(() => useSnackbarStore.getState().hide());

test('changing province invalidates weather for this home', async () => {
  updateHomeMock.mockResolvedValue({ ...sampleHome, province: '79' });
  const { queryClient } = await renderWithProviders(
    <HomeEditSheet open home={sampleHome} onClose={jest.fn()} />,
  );
  const invalidateSpy = jest.spyOn(queryClient, 'invalidateQueries');
  await fireEvent.press(screen.getByRole('button', { name: /Province|Tỉnh/i }));
  await fireEvent.press(await screen.findByRole('radio', { name: 'TP.HCM' }));
  await fireEvent.press(screen.getByRole('button', { name: /Save changes|Lưu thay đổi/i }));
  await waitFor(() => expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['weather', 'h1'] }));
});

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

test('validates area bounds, accepts comma decimals and maps unknown_province', async () => {
  updateHomeMock.mockRejectedValueOnce(
    new ApiError(422, 'Unknown province', { code: 'unknown_province' }),
  );
  await renderWithProviders(<HomeEditSheet open home={sampleHome} onClose={jest.fn()} />);

  const areaInput = screen.getByDisplayValue('75');
  await fireEvent.changeText(areaInput, '72.123');
  expect(screen.queryByRole('button', { name: /Save changes|Lưu thay đổi/i })).toBeNull();
  expect(screen.getByText(i18n.t('home.edit.areaInvalid'))).toBeOnTheScreen();

  await fireEvent.changeText(areaInput, '72,5');
  await fireEvent.press(screen.getByRole('button', { name: /Save changes|Lưu thay đổi/i }));
  await waitFor(() => expect(updateHomeMock).toHaveBeenCalledWith({ floor_area_m2: '72.5' }));
  expect(await screen.findByText(i18n.t('home.edit.unknownProvince'))).toBeOnTheScreen();
});
