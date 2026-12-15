import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { conversationsQuery } from '@/features/copilot/queries';
import { home, viewerHome } from '@/features/household/fixtures';
import { homeQuery } from '@/features/household/queries';
import { consentsQuery } from '@/features/privacy/queries';
import { i18n } from '@/i18n';
import labels from '@/i18n/locales/areas/wappi.en.json';
import { apiClient } from '@/lib/auth/session';
import { copilotThreads } from '@/stores/copilot-thread-store';
import { useSnackbarStore } from '@/stores/snackbar-store';

import { WappiScreen as Wappi } from './wappi-screen';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn(), stream: jest.fn() } }));
jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useFocusEffect: jest.requireActual('react').useEffect,
  useIsFocused: () => true,
}));
jest.mock('@/hooks/use-tab-bar-inset', () => ({ useTabBarInset: () => 84 }));
jest.mock('expo-audio', () => ({
  requestRecordingPermissionsAsync: jest.fn(),
  RecordingPresets: { HIGH_QUALITY: {} },
}));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn() }));

export const question = 'How much will I pay this cycle?';

beforeEach(async () => {
  // A still Wappi: its frame loop would redraw the whole screen test thirty times a second.
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  await i18n.changeLanguage('en');
  jest.clearAllMocks();
  // A queued once-stream from a failed test must not leak into the next one.
  jest.mocked(apiClient.stream).mockReset();
});

afterEach(() => {
  useSnackbarStore.getState().hide();
  copilotThreads.reset();
});

export async function openWappi({ viewer = false, granted = false, hasHistory = false } = {}) {
  const selectedHome = viewer ? viewerHome : home;
  const client = new QueryClient({
    defaultOptions: {
      queries: { staleTime: Infinity, gcTime: Infinity, retry: false },
      mutations: { gcTime: Infinity },
    },
  });
  client.setQueryData(homeQuery().queryKey, selectedHome);
  client.setQueryData(consentsQuery().queryKey, [{ purpose: 'wappi', granted }]);
  client.setQueryData(
    conversationsQuery(selectedHome.id).queryKey,
    hasHistory ? [{ id: 'thread', title: 'Our bill', pinned: false, updatedAt: 1 }] : [],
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

export async function press(name: string) {
  await act(async () => {
    await fireEvent.press(screen.getByRole('button', { name }));
  });
}

export function streamEvents(events: [string, unknown][], keepOpen = false) {
  let source!: ReadableStreamDefaultController<Uint8Array>;
  const encode = (name: string, data: unknown) =>
    new TextEncoder().encode(`event: ${name}\ndata: ${JSON.stringify(data)}\n\n`);
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      source = controller;
      for (const [name, data] of events) controller.enqueue(encode(name, data));
      if (!keepOpen) controller.close();
    },
  });
  jest.mocked(apiClient.stream).mockResolvedValueOnce({
    body,
    headers: new Headers({ 'Content-Type': 'text/event-stream' }),
  } as Awaited<ReturnType<typeof apiClient.stream>>);
  return {
    push: (name: string, data: unknown) => source.enqueue(encode(name, data)),
    close: () => source.close(),
  };
}

export function streamPartial() {
  streamEvents([['token', { text: 'The current bill' }]]);
}

export function useServerThread() {
  const reply = {
    intent: 'usage',
    tier: 'measured',
    text: 'The bill is higher this cycle.',
    steps: [],
    sql: null,
    sources: [],
    widgets: [{ kind: 'weather', temp: 27, feels: 29, humidity: 65 }],
    followUps: [],
  };
  const at = '2026-12-05T12:00:00Z';
  const user = (id: string, content: string) => ({
    role: 'user',
    id,
    content,
    reply: null,
    feedback: null,
    created_at: at,
  });
  const assistant = (id: string, content: string) => ({
    role: 'assistant',
    id,
    content,
    reply: { ...reply, text: content },
    feedback: null,
    created_at: at,
  });
  const messages = [user('question', question), assistant('answer', reply.text)];
  jest.mocked(apiClient.request).mockImplementation(async (path, options) => {
    if (path === '/copilot/conversations/thread')
      return options.schema.parse({
        id: 'thread',
        title: null,
        pinned: false,
        updated_at: at,
        messages,
      });
    if (path === '/copilot/messages/answer/feedback') return undefined;
    throw new Error('Unexpected API request');
  });
  streamEvents([
    ['meta', { conversation_id: 'thread', message_id: 'answer' }],
    ['done', { message_id: 'answer', reply }],
  ]);
  return { reply, messages, user, assistant };
}

export async function sendQuestion(text: string) {
  await fireEvent.changeText(screen.getByLabelText(labels.composer), text);
  await press(labels.send);
}
