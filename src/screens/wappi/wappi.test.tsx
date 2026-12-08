import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { conversationsQuery } from '@/features/copilot/queries';
import { replyTo, suggestions } from '@/features/copilot/replies';
import { home, viewerHome } from '@/features/household/mock-data';
import { homeQuery } from '@/features/household/queries';
import { consentsQuery } from '@/features/privacy/queries';
import { i18n } from '@/i18n';
import { apiClient } from '@/lib/session';
import labels from '@/i18n/locales/areas/wappi.en.json';
import { useMockScenarioStore } from '@/stores/mock-scenario-store';

import { Wappi } from './index';

jest.mock('@/lib/session', () => ({ apiClient: { request: jest.fn() } }));
jest.mock('@/screens/app-header/header-actions', () => ({ HeaderActions: () => null }));
jest.mock('@/screens/no-home', () => ({ NoHome: () => null }));
jest.mock('expo-router', () => ({ Link: 'Link' }));
jest.mock('@/hooks/use-tab-bar-inset', () => ({ useTabBarInset: () => 84 }));

beforeEach(async () => {
  await i18n.changeLanguage('en');
  useMockScenarioStore.setState({ scenario: 'normal' });
  jest.mocked(apiClient.request).mockResolvedValue({ purpose: 'wappi', granted: true });
});

async function openWappi(
  options: { withHistory?: boolean; viewer?: boolean; consentsLoading?: boolean } = {},
) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { staleTime: Infinity, gcTime: Infinity },
      mutations: { gcTime: Infinity },
    },
  });
  client.setQueryData(homeQuery().queryKey, options.viewer ? viewerHome : home);
  if (!options.consentsLoading) {
    client.setQueryData(consentsQuery().queryKey, [{ purpose: 'wappi', granted: false }]);
  }
  client.setQueryData(
    conversationsQuery().queryKey,
    options.withHistory
      ? [
          {
            id: 'one',
            title: 'First thread',
            pinned: false,
            updatedAt: '2026-12-05T12:00:00Z',
            messages: [replyTo(suggestions[0].en)],
          },
        ]
      : [],
  );
  await render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>
        <Wappi />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );
  return client;
}

async function press(name: string) {
  await fireEvent.press(screen.getByRole('button', { name }));
}

test('waits for consent, keeps a declined draft, and replies after 800 ms', async () => {
  jest.useFakeTimers();
  try {
    const client = await openWappi();
    await fireEvent.changeText(screen.getByLabelText(labels.composer), suggestions[0].en);
    await press(labels.send);
    expect(screen.getByText(labels.consent.title)).toBeTruthy();
    expect(client.getQueryData(conversationsQuery().queryKey)).toEqual([]);

    await press(labels.consent.decline);
    expect(screen.getByLabelText(labels.composer).props.value).toBe(suggestions[0].en);
    await press(labels.send);
    await press(labels.consent.accept);
    expect(apiClient.request).toHaveBeenCalledWith(
      '/users/me/consents/wappi',
      expect.objectContaining({ method: 'PUT', body: { granted: true } }),
    );
    expect(screen.queryByTestId('widget-devices')).toBeNull();
    await act(() => jest.advanceTimersByTimeAsync(799));
    expect(screen.queryByTestId('widget-devices')).toBeNull();
    await act(() => jest.advanceTimersByTimeAsync(1));
    expect(await screen.findByTestId('widget-devices')).toBeTruthy();
  } finally {
    jest.useRealTimers();
  }
});

test('does not ask for consent again while the consents are still loading', async () => {
  jest.mocked(apiClient.request).mockReturnValue(new Promise(() => {}));
  await openWappi({ consentsLoading: true });
  await fireEvent.changeText(screen.getByLabelText(labels.composer), suggestions[0].en);
  await press(labels.send);
  expect(screen.queryByText(labels.consent.title)).toBeNull();
  expect(screen.getByLabelText(labels.composer).props.value).toBe(suggestions[0].en);
});

test('restores a deleted conversation within 5 seconds, then expires a later deletion', async () => {
  jest.useFakeTimers();
  try {
    const client = await openWappi({ withHistory: true });
    await press(labels.history.title);
    await press(labels.history.delete);
    await act(() => jest.advanceTimersByTimeAsync(0));
    expect(screen.queryByText('First thread')).toBeNull();
    await act(() => jest.advanceTimersByTimeAsync(4999));
    await press(labels.history.undo);
    await act(() => jest.advanceTimersByTimeAsync(0));
    expect(screen.getByText('First thread')).toBeTruthy();
    await press(labels.history.delete);
    await act(() => jest.advanceTimersByTimeAsync(5000));
    expect(screen.queryByRole('button', { name: labels.history.undo })).toBeNull();
    expect(client.getQueryData(conversationsQuery().queryKey)).toEqual([]);
  } finally {
    jest.useRealTimers();
  }
});

test('shows suggestions and a send action without a microphone', async () => {
  await openWappi();
  expect(screen.getByRole('button', { name: labels.send })).toBeTruthy();
  expect(screen.getByRole('button', { name: suggestions[0].en })).toBeTruthy();
  expect(screen.queryByRole('button', { name: /microphone|voice/i })).toBeNull();
});

test('lets demo guests ask Wappi (07-NV-01)', async () => {
  await openWappi({ withHistory: true, viewer: true });
  expect(screen.getByRole('button', { name: labels.send })).toBeTruthy();
  expect(screen.getByLabelText(labels.composer)).toBeTruthy();
});

test('keeps the no-home state clear of the floating tab bar', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
  client.setQueryData(homeQuery().queryKey, null);
  await render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>
        <Wappi />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );
  expect(screen.getByTestId('wappi-screen')).toHaveStyle({ paddingBottom: 84 });
});
