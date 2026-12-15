import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { createAudioPlayer, requestRecordingPermissionsAsync, type AudioStatus } from 'expo-audio';
import { File, Paths } from 'expo-file-system';
import { ExpoRoot } from 'expo-router';
import type { ComponentType } from 'react';
import { AccessibilityInfo } from 'react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { conversationsQuery } from '@/features/copilot/queries';
import { home } from '@/features/household/fixtures';
import { homeQuery } from '@/features/household/queries';
import { consentsQuery } from '@/features/privacy/queries';
import { i18n } from '@/i18n';
import { apiClient } from '@/lib/auth/session';
import { ApiError } from '@/lib/errors';

import WappiVoice from '@/app/(app)/wappi/voice';
import { WappiScreen as Wappi } from '@/screens/wappi/wappi-screen';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn(), stream: jest.fn() } }));
jest.mock('expo-audio', () => ({
  AudioModule: {
    AudioRecorder: class {
      uri = mockRecordingFile().uri;
      isRecording = false;
      prepareToRecordAsync = async () => {};
      record = () => {
        this.isRecording = true;
      };
      getStatus = () => ({
        isRecording: this.isRecording,
        fileSize: 3,
        metering: mockMetering,
      });
      stop = async () => {
        this.isRecording = false;
        await mockRecordingFile().write(new Uint8Array([1, 2, 3]));
      };
      release = () => {};
    },
  },
  createAudioPlayer: jest.fn(),
  requestRecordingPermissionsAsync: jest.fn(),
  setAudioModeAsync: async () => {},
  RecordingPresets: { HIGH_QUALITY: {} },
}));

const mockRecordingFile = () => new File(Paths.cache, 'recording.m4a');
let mockMetering: number;
const granted = {
  granted: true,
  status: 'granted',
  expires: 'never',
  canAskAgain: true,
} as Awaited<ReturnType<typeof requestRecordingPermissionsAsync>>;

beforeEach(async () => {
  // A still Wappi: its frame loop would redraw on every faked animation frame.
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  jest.mocked(apiClient.request).mockReset();
  jest.mocked(apiClient.stream).mockReset();
  jest.mocked(createAudioPlayer).mockReset();
  jest.mocked(requestRecordingPermissionsAsync).mockReset();
  await i18n.changeLanguage('en');
  jest.mocked(requestRecordingPermissionsAsync).mockResolvedValue(granted);
  mockMetering = -20;
});

afterEach(() => {
  jest.useRealTimers();
});

async function open(initialUrl = '/voice') {
  const client = new QueryClient({
    defaultOptions: {
      queries: { staleTime: Infinity, gcTime: Infinity, retry: false },
      mutations: { gcTime: Infinity },
    },
  });
  client.setQueryData(homeQuery().queryKey, home);
  client.setQueryData(consentsQuery().queryKey, [{ purpose: 'wappi', granted: true }]);
  client.setQueryData(conversationsQuery(home.id).queryKey, []);
  jest.useFakeTimers();
  const routes: Record<string, ComponentType> = {
    './index.tsx': Wappi,
    './voice.tsx': WappiVoice,
  };
  const context = Object.assign((key: string) => ({ default: routes[key] }), {
    keys: () => Object.keys(routes),
    resolve: (key: string) => key,
    id: 'wappi-test',
  });
  await render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>
        <ExpoRoot context={context} location={`wattprint://test${initialUrl}`} />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );
}

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const advance = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms));

function returnTranscript(text: string) {
  jest
    .mocked(apiClient.request)
    .mockImplementationOnce(async (_path, options) =>
      options.schema.parse({ text, language: 'en', duration: 1 }),
    );
}

async function finishSpokenTurn() {
  await advance(100);
  mockMetering = -100;
  await advance(700);
}

test('masks personal data in a hands-free transcript before it reaches chat', async () => {
  returnTranscript('Email me at house@example.com');
  await open();
  await press('Tap to talk');
  await finishSpokenTurn();
  expect(apiClient.stream).toHaveBeenCalledWith(
    '/copilot/chat',
    expect.objectContaining({
      body: expect.objectContaining({ question: 'Email me at [email]' }),
    }),
  );
});

test('places a transcript in the composer and blocks sending its personal data', async () => {
  const text = 'Email me at house@example.com';
  returnTranscript(text);
  await open('/');
  await press('Record a question');
  await press('Finish recording');
  await advance(100);
  const composer = screen.getByDisplayValue(text);
  expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
  await fireEvent(composer, 'submitEditing');
  expect(apiClient.stream).not.toHaveBeenCalled();
});

test('shows the retry prompt only after 15 seconds of silence', async () => {
  mockMetering = -100;
  await open();
  await press('Tap to talk');
  await advance(14_900);
  expect(screen.getByText('Listening')).toBeTruthy();
  await advance(100);
  expect(screen.getByRole('button', { name: 'Tap to talk again' })).toBeTruthy();
  expect(apiClient.request).not.toHaveBeenCalled();
});

test.each([
  [413, 'That recording is too large. Try a shorter question.'],
  [429, 'Too many voice requests. Try again in a minute.'],
  [503, 'Wappi voice is temporarily unavailable.'],
])('shows the voice message for HTTP %i with the regular talk button', async (status, message) => {
  await open();
  mockMetering = -100;
  await press('Tap to talk');
  await advance(15_000);
  jest.mocked(apiClient.request).mockRejectedValueOnce(new ApiError(status, undefined, {}));
  await press('Tap to talk again');
  mockMetering = -20;
  await finishSpokenTurn();
  expect(screen.getByText(message)).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Tap to talk' })).toBeTruthy();
});

function streamAnswer() {
  const text = 'You used seven kilowatt-hours.';
  const events = [
    ['meta', { conversation_id: 'thread', message_id: 'answer' }],
    ['token', { text }],
    [
      'done',
      {
        message_id: 'answer',
        reply: {
          intent: 'usage',
          tier: 'measured',
          text,
          steps: [],
          sql: null,
          sources: [],
          widgets: [],
          followUps: [],
        },
      },
    ],
  ];
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const [event, data] of events) {
        controller.enqueue(
          new TextEncoder().encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`),
        );
      }
      controller.close();
    },
  });
  return body;
}

const mp3 = (byte: number) => ({
  body: null,
  headers: new Headers({ 'Content-Type': 'audio/mpeg' }),
  bytes: async () => new Uint8Array([byte]),
});

function stubPlayer(afterPlays: number) {
  const played: number[] = [];
  jest.mocked(createAudioPlayer).mockImplementation((uri) => {
    let update: (status: Partial<AudioStatus>) => void;
    return {
      addListener: (_event: string, listener: typeof update) => {
        update = listener;
        return { remove: () => {} };
      },
      play: () => {
        played.push(new File(uri as string).bytesSync()[0]);
        if (played.length === afterPlays) update({ playing: true });
        update({ didJustFinish: true });
      },
      pause: () => {},
      remove: () => {},
    } as unknown as ReturnType<typeof createAudioPlayer>;
  });
  return played;
}

test('plays the stored answer when the live player finishes without reporting playback', async () => {
  returnTranscript('How much energy did I use?');
  jest
    .mocked(apiClient.stream)
    .mockResolvedValueOnce({
      body: streamAnswer(),
      headers: new Headers({ 'Content-Type': 'text/event-stream' }),
    } as Awaited<ReturnType<typeof apiClient.stream>>)
    .mockResolvedValueOnce(mp3(1) as Awaited<ReturnType<typeof apiClient.stream>>)
    .mockResolvedValueOnce(mp3(2) as Awaited<ReturnType<typeof apiClient.stream>>);
  const played = stubPlayer(2);
  await open();
  await press('Tap to talk');
  await finishSpokenTurn();
  expect(apiClient.stream).toHaveBeenCalledWith(
    '/copilot/messages/answer/speech?lang=en',
    expect.objectContaining({ headers: { Accept: 'audio/mpeg' } }),
  );
  expect(played).toEqual([1, 2]);
});

test('still plays the whole answer when a spoken part fails to load', async () => {
  returnTranscript('How much energy did I use?');
  jest
    .mocked(apiClient.stream)
    .mockResolvedValueOnce({
      body: streamAnswer(),
      headers: new Headers({ 'Content-Type': 'text/event-stream' }),
    } as Awaited<ReturnType<typeof apiClient.stream>>)
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce(mp3(2) as Awaited<ReturnType<typeof apiClient.stream>>);
  const played = stubPlayer(1);
  await open();
  await press('Tap to talk');
  await finishSpokenTurn();
  expect(played).toEqual([2]);
});
