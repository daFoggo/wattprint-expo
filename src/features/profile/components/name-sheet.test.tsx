import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { renameMe } from '@/features/profile/api';
import { i18n } from '@/i18n';

import { NameSheet } from './name-sheet';

jest.mock('@/lib/auth/session', () => ({ signOutAndClear: jest.fn() }));
jest.mock('@/features/profile/api', () => ({ renameMe: jest.fn() }));

test('refuses a blank name and saves a trimmed one', async () => {
  await i18n.changeLanguage('vi');
  const onClose = jest.fn();
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false, gcTime: Infinity } },
  });
  await render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>
        <NameSheet open initialName=" " onClose={onClose} />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );

  await fireEvent.press(screen.getByRole('button', { name: i18n.t('account.name.save') }));
  expect(screen.getByText(i18n.t('account.name.required'))).toBeTruthy();
  expect(renameMe).not.toHaveBeenCalled();

  await fireEvent.changeText(screen.getByLabelText(i18n.t('account.name.label')), ' An ');
  await fireEvent.press(screen.getByRole('button', { name: i18n.t('account.name.save') }));
  await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  expect(jest.mocked(renameMe).mock.calls[0][0]).toBe('An');
});
