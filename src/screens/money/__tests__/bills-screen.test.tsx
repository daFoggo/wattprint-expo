import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { router } from 'expo-router';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { billingKeys } from '@/features/billing/queries';
import type { PastBill } from '@/features/billing/schemas';
import { i18n } from '@/i18n';
import { BillsScreen as MoneyBills } from '@/screens/money/bills-screen';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));

const bills: PastBill[] = [
  {
    periodStart: '2026-08-15',
    periodEnd: '2026-09-14',
    month: '2026-08',
    kwh: 350,
    cost: 1_000_000,
    coverage: 1,
    tariffStraddle: false,
  },
  {
    periodStart: '2026-09-15',
    periodEnd: '2026-10-14',
    month: '2026-09',
    kwh: 380,
    cost: 1_100_000,
    coverage: 0.9,
    tariffStraddle: false,
  },
  {
    periodStart: '2026-10-15',
    periodEnd: '2026-11-14',
    month: '2026-10',
    kwh: 412,
    cost: 1_200_000,
    coverage: 1,
    tariffStraddle: false,
  },
];

function renderBills(seededBills: PastBill[] = bills) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });
  client.setQueryData(billingKeys.past, seededBills);
  return render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>
        <MoneyBills />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );
}

beforeEach(async () => {
  jest.clearAllMocks();
  await i18n.changeLanguage('vi');
});

test('shows average, 12-cycle chart, and updates callout when tapping a bar or row', async () => {
  await renderBills();

  // Average of 1.0M, 1.1M, 1.2M = 1.1M
  expect(await screen.findByText(/1\.100\.000/)).toBeOnTheScreen();

  // Default selected cycle is the newest (10/2026)
  const callout = screen.getByTestId('selected-bill-callout');
  expect(within(callout).getByText('Kỳ 10/2026')).toBeOnTheScreen();
  expect(within(callout).getByText('+9%')).toBeOnTheScreen();

  // Tapping the September bar updates the callout and surfaces its missing coverage
  await fireEvent.press(screen.getByTestId('select-bar-2026-09-15'));
  expect(
    within(screen.getByTestId('selected-bill-callout')).getByText('Kỳ 9/2026'),
  ).toBeOnTheScreen();
  expect(
    within(screen.getByTestId('selected-bill-callout')).getByText('Thiếu 10% dữ liệu'),
  ).toBeOnTheScreen();

  // Tapping the August row updates the callout as well
  await fireEvent.press(screen.getByTestId('bill-row-2026-08-15'));
  expect(
    within(screen.getByTestId('selected-bill-callout')).getByText('Kỳ 8/2026'),
  ).toBeOnTheScreen();
});

test('shows empty state when there are no ended cycles yet', async () => {
  await renderBills([]);
  expect(await screen.findByRole('header', { name: 'Chưa có kỳ nào' })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Quay lại' }));
  expect(router.back).toHaveBeenCalled();
});

test('shows a sample preview with the empty title when there are no past bills', async () => {
  await renderBills([]);
  expect(
    await screen.findByRole('header', { name: i18n.t('money.noPastBills') }),
  ).toBeOnTheScreen();
  expect(screen.getByTestId('preview-sample')).toBeOnTheScreen();
});

test('uses the singular label for an average based on one cycle in English', async () => {
  await i18n.changeLanguage('en');
  await renderBills([bills[0]]);
  expect(screen.getByText('Average per cycle (1 cycle)')).toBeOnTheScreen();
});
