import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';

import '@/i18n';
import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import mock from '@/i18n/locales/areas/mock.en.json';
import en from '@/i18n/locales/en.json';
import { useMockScenarioStore } from '@/stores/mock-scenario-store';

import { SettingsDev } from '.';

jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));

afterEach(() => useMockScenarioStore.getState().setScenario('normal'));

async function renderSettingsDev(client = new QueryClient()) {
  await render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>
        <SettingsDev />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );
}

test('selects the scenario and resets cached queries', async () => {
  const client = new QueryClient();
  client.setQueryData(['mock-test'], 'normal');
  await renderSettingsDev(client);

  await fireEvent.press(screen.getByRole('radio', { name: mock.scenarios.daily }));

  expect(useMockScenarioStore.getState().scenario).toBe('daily');
  expect(screen.getByRole('radio', { name: mock.scenarios.daily, checked: true })).toBeTruthy();
  expect(client.getQueryData(['mock-test'])).toBeUndefined();
});

test('opens and closes the demo modal with an accessible close action', async () => {
  await renderSettingsDev();
  await fireEvent.press(screen.getByText(en.settings.openModal));
  expect(await screen.findByText(en.settings.modalBody)).toBeTruthy();
  expect(screen.getAllByRole('header', { name: en.settings.modalTitle })).toHaveLength(1);
  expect(screen.queryByText('X')).toBeNull();
  expect(screen.queryByText(en.common.close)).toBeNull();

  await fireEvent.press(screen.getByLabelText(en.common.close));
  expect(screen.queryByText(en.settings.modalBody)).toBeNull();
});
