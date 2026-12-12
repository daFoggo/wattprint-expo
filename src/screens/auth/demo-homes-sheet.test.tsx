import { OverlayProvider } from '@gluestack-ui/core/overlay/creator';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { fetchDemoHomes } from '@/features/household/api';
import { i18n } from '@/i18n';
import { NetworkError } from '@/lib/errors';

import { DemoHomesSheet } from './demo-homes-sheet';

jest.mock('@/features/household/api', () => ({ fetchDemoHomes: jest.fn() }));

const mockFetchDemoHomes = fetchDemoHomes as jest.Mock;

function renderSheet(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  return render(
    <OverlayProvider>
      <QueryClientProvider client={client}>{ui}</QueryClientProvider>
    </OverlayProvider>,
  );
}

beforeEach(async () => {
  jest.clearAllMocks();
  await i18n.changeLanguage('vi');
});

describe('DemoHomesSheet', () => {
  it('lists demo homes with initials, device count, read-only chip and calls onSelect', async () => {
    const onSelect = jest.fn();
    mockFetchDemoHomes.mockResolvedValue([
      {
        key: 'cg',
        house: 2,
        name: 'Nhà Cầu Giấy',
        devices: [
          { label: 'Fridge', name: 'Tủ lạnh' },
          { label: 'AC', name: 'Điều hoà' },
        ],
      },
      { key: 'td', house: 3, name: 'Căn hộ Thủ Đức', devices: [] },
    ]);

    await renderSheet(<DemoHomesSheet isOpen onClose={jest.fn()} onSelect={onSelect} />);

    expect(await screen.findByText('Nhà Cầu Giấy')).toBeTruthy();
    expect(screen.getByText('CG')).toBeTruthy();
    expect(screen.getByText('2 thiết bị')).toBeTruthy();
    expect(screen.getAllByText('chỉ đọc').length).toBe(2);

    await fireEvent.press(screen.getByRole('button', { name: /Nhà Cầu Giấy/ }));
    expect(onSelect).toHaveBeenCalledWith('cg');
  });

  it('shows loading state while fetching demo homes', async () => {
    mockFetchDemoHomes.mockReturnValue(new Promise(() => undefined));

    await renderSheet(<DemoHomesSheet isOpen onClose={jest.fn()} onSelect={jest.fn()} />);

    expect((await screen.findAllByRole('progressbar')).length).toBeGreaterThan(0);
  });

  it('shows error state and retries when retry is pressed', async () => {
    mockFetchDemoHomes
      .mockRejectedValueOnce(new NetworkError('offline'))
      .mockResolvedValueOnce([{ key: 'hc', house: 5, name: 'Nhà phố Hải Châu', devices: [] }]);

    await renderSheet(<DemoHomesSheet isOpen onClose={jest.fn()} onSelect={jest.fn()} />);

    const retry = await screen.findByRole('button', { name: 'Thử lại' });
    await fireEvent.press(retry);

    await waitFor(() => expect(screen.getByText('Nhà phố Hải Châu')).toBeTruthy());
    expect(mockFetchDemoHomes).toHaveBeenCalledTimes(2);
  });

  it('shows empty state when no demo homes are returned', async () => {
    mockFetchDemoHomes.mockResolvedValue([]);

    await renderSheet(<DemoHomesSheet isOpen onClose={jest.fn()} onSelect={jest.fn()} />);

    expect(await screen.findByText('Chưa có nhà mẫu nào.')).toBeTruthy();
  });
});
