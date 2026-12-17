import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { createAudioPlayer, requestRecordingPermissionsAsync, type AudioStatus } from 'expo-audio';
import { File, Paths } from 'expo-file-system';
import { ExpoRoot } from 'expo-router';
import type { ComponentType } from 'react';
import { AccessibilityInfo } from 'react-native';

import WappiVoice from '@/app/(app)/wappi/voice';
import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { conversationsQuery } from '@/features/copilot/queries';
import { homeQuery } from '@/features/household/queries';
import { consentsQuery } from '@/features/privacy/queries';
import { i18n } from '@/i18n';
import { apiClient } from '@/lib/auth/session';
import { ApiError } from '@/lib/errors';
import { WappiScreen as Wappi } from '@/screens/wappi/wappi-screen';
import { selectCopilotActiveId, useCopilotThreadStore } from '@/stores/copilot-thread-store';
import { home } from '@/test/fixtures/household';

let recordStarts = 0;

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn(), stream: jest.fn() } }));
jest.mock('expo-audio', () => ({
  AudioModule: {
    AudioRecorder: class {
      uri = mockRecordingFile().uri;
      isRecording = false;
      prepareToRecordAsync = async () => {};
      record = () => {
        recordStarts += 1;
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
  useCopilotThreadStore.getState().reset();
  jest.mocked(requestRecordingPermissionsAsync).mockResolvedValue(granted);
  mockMetering = -20;
  recordStarts = 0;
});

afterEach(() => {
  jest.useRealTimers();
});

async function open(initialUrl = '/voice', { consented = true } = {}) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { staleTime: Infinity, gcTime: Infinity, retry: false },
      mutations: { gcTime: Infinity },
    },
  });
  client.setQueryData(homeQuery().queryKey, home);
  client.setQueryData(
    consentsQuery().queryKey,
    consented ? [{ purpose: 'wappi', granted: true }] : [],
  );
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
  await advance(0);
  return client;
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
  await advance(150);
  mockMetering = -100;
  await advance(700);
}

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
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const [event, data] of events) {
        controller.enqueue(
          new TextEncoder().encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`),
        );
      }
      controller.close();
    },
  });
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

function deferPlayer() {
  let finish!: () => void;
  jest.mocked(createAudioPlayer).mockImplementation(() => {
    let update: (status: Partial<AudioStatus>) => void;
    return {
      addListener: (_event: string, listener: typeof update) => {
        update = listener;
        return { remove: () => {} };
      },
      play: () => {
        update({ playing: true });
        finish = () => update({ didJustFinish: true });
      },
      pause: () => {},
      remove: () => {},
    } as unknown as ReturnType<typeof createAudioPlayer>;
  });
  return () => act(async () => finish());
}

test('auto-starts when consented, lets End return to idle, and restarts from the Wappi stage', async () => {
  await open();
  expect(screen.getByText('Listening')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Send' })).toBeTruthy();

  await press('End');
  await advance(0);
  expect(screen.getByRole('button', { name: 'Talk' })).toBeTruthy();

  await fireEvent.press(screen.getByTestId('voice-stage', { includeHiddenElements: true }));
  await advance(0);
  expect(screen.getByRole('button', { name: 'Send' })).toBeTruthy();
});

test('accepting consent starts once with a single permission request', async () => {
  jest
    .mocked(apiClient.request)
    .mockImplementationOnce(async (_path, options) =>
      options.schema.parse({ purpose: 'wappi', granted: true }),
    );
  await open('/voice', { consented: false });
  expect(screen.getByRole('button', { name: 'Talk' })).toBeTruthy();
  expect(screen.queryByText(i18n.t('wappi.consent.title'))).toBeNull();
  expect(requestRecordingPermissionsAsync).not.toHaveBeenCalled();

  await press('Talk');
  expect(screen.getByText(i18n.t('wappi.consent.title'))).toBeTruthy();
  await press(i18n.t('wappi.consent.accept'));
  await advance(0);

  expect(requestRecordingPermissionsAsync).toHaveBeenCalledTimes(1);
  expect(recordStarts).toBe(1);
  expect(screen.getByRole('button', { name: 'Send' })).toBeTruthy();
});

test('shows Starting label only if permission takes more than 350 ms', async () => {
  let grant!: (res: typeof granted) => void;
  jest.mocked(requestRecordingPermissionsAsync).mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        grant = resolve;
      }),
  );
  await open();
  expect(screen.queryByRole('button', { name: 'Starting' })).toBeNull();
  await advance(350);
  expect(screen.getByRole('button', { name: 'Starting' })).toBeTruthy();
  await act(async () => grant(granted));
  await advance(0);
  expect(screen.getByRole('button', { name: 'Send' })).toBeTruthy();
});

test('masks personal data in a hands-free transcript before it reaches chat', async () => {
  returnTranscript('Email me at house@example.com');
  await open();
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

test('ignores a transient spike and prompts Talk again after 15 seconds of silence', async () => {
  mockMetering = -100;
  await open();
  mockMetering = -18;
  await advance(100);
  mockMetering = -100;
  await advance(14_800);
  expect(screen.getByText('Listening')).toBeTruthy();
  await advance(100);
  expect(screen.getByRole('button', { name: 'Talk again' })).toBeTruthy();
  expect(apiClient.request).not.toHaveBeenCalled();
});

test('auto-resumes on empty speech twice and stops on the third consecutive empty turn', async () => {
  returnTranscript('');
  returnTranscript('');
  returnTranscript('');
  await open();

  await finishSpokenTurn();
  expect(recordStarts).toBe(2);
  expect(screen.getByRole('button', { name: 'Send' })).toBeTruthy();

  mockMetering = -20;
  await finishSpokenTurn();
  expect(recordStarts).toBe(3);

  mockMetering = -20;
  await finishSpokenTurn();
  expect(screen.getByRole('button', { name: 'Didn’t hear you' })).toBeTruthy();
  expect(screen.getByText('Wappi didn’t hear a question. Try again.')).toBeTruthy();
});

test('waits 350 ms echo cooldown after speaking, or resumes at once when interrupted', async () => {
  returnTranscript('How much today?');
  jest
    .mocked(apiClient.stream)
    .mockResolvedValueOnce({
      body: streamAnswer(),
      headers: new Headers({ 'Content-Type': 'text/event-stream' }),
    } as Awaited<ReturnType<typeof apiClient.stream>>)
    .mockResolvedValueOnce(mp3(1) as Awaited<ReturnType<typeof apiClient.stream>>);
  const finishPlayback = deferPlayer();

  await open();
  expect(recordStarts).toBe(1);
  await finishSpokenTurn();
  expect(screen.getByRole('button', { name: 'Interrupt' })).toBeTruthy();
  await finishPlayback();

  expect(recordStarts).toBe(1);
  await advance(300);
  expect(recordStarts).toBe(1);
  await advance(50);
  expect(recordStarts).toBe(2);

  // Interrupt cuts TTS immediately and re-opens the microphone without the 350 ms wait.
  returnTranscript('And yesterday?');
  jest
    .mocked(apiClient.stream)
    .mockResolvedValueOnce({
      body: streamAnswer(),
      headers: new Headers({ 'Content-Type': 'text/event-stream' }),
    } as Awaited<ReturnType<typeof apiClient.stream>>)
    .mockResolvedValueOnce(mp3(1) as Awaited<ReturnType<typeof apiClient.stream>>);
  deferPlayer();
  mockMetering = -20;
  await finishSpokenTurn();
  await press('Interrupt');
  await advance(0);
  expect(recordStarts).toBe(3);
});

test('interrupts mid-stream immediately and drains the remaining chat events in background', async () => {
  returnTranscript('Check my AC usage');
  let streamController!: ReadableStreamDefaultController<Uint8Array>;
  const openStream = new ReadableStream<Uint8Array>({
    start(controller) {
      streamController = controller;
      controller.enqueue(
        new TextEncoder().encode(
          `event: meta\ndata: ${JSON.stringify({ conversation_id: 'thread-mid', message_id: 'ans-mid' })}\n\n`,
        ),
      );
      controller.enqueue(
        new TextEncoder().encode(
          `event: token\ndata: ${JSON.stringify({ text: 'Here is the first part of the answer. ' })}\n\n`,
        ),
      );
    },
  });
  jest
    .mocked(apiClient.stream)
    .mockResolvedValueOnce({
      body: openStream,
      headers: new Headers({ 'Content-Type': 'text/event-stream' }),
    } as Awaited<ReturnType<typeof apiClient.stream>>)
    .mockResolvedValueOnce(mp3(1) as Awaited<ReturnType<typeof apiClient.stream>>);
  deferPlayer();

  const client = await open();
  expect(recordStarts).toBe(1);
  await finishSpokenTurn();
  expect(screen.getByRole('button', { name: 'Interrupt' })).toBeTruthy();

  // Interrupt while SSE stream is still open (`done` has not arrived yet).
  await press('Interrupt');
  await advance(0);
  expect(recordStarts).toBe(2);
  expect(screen.getByRole('button', { name: 'Send' })).toBeTruthy();

  await act(async () => {
    streamController.enqueue(
      new TextEncoder().encode(
        `event: done\ndata: ${JSON.stringify({
          message_id: 'ans-mid',
          reply: {
            intent: 'usage',
            tier: 'measured',
            text: 'Here is the first part of the answer. Full reply.',
            steps: [],
            sql: null,
            sources: [],
            widgets: [],
            followUps: [],
          },
        })}\n\n`,
      ),
    );
    streamController.close();
  });
  expect(selectCopilotActiveId(home.id)(useCopilotThreadStore.getState())).toBe('thread-mid');
  expect(client.getQueryState(conversationsQuery(home.id).queryKey)?.isInvalidated).toBe(true);
});

test('pressing Thinking cancels the in-flight turn and returns to Talk', async () => {
  jest.mocked(apiClient.request).mockImplementationOnce(
    (_path, options) =>
      new Promise((_, reject) => {
        options.signal?.addEventListener('abort', () => reject(new Error('Aborted')), {
          once: true,
        });
      }),
  );
  await open();
  await finishSpokenTurn();
  expect(screen.getByRole('button', { name: 'Thinking' })).toBeTruthy();
  await press('Thinking');
  await advance(0);
  expect(screen.getByRole('button', { name: 'Talk' })).toBeTruthy();
});

test.each([
  [413, 'That recording is too large. Try a shorter question.'],
  [429, 'Too many voice requests. Try again in a minute.'],
  [503, 'Wappi voice is temporarily unavailable.'],
])('shows the voice message for HTTP %i with Try again', async (status, message) => {
  jest.mocked(apiClient.request).mockRejectedValueOnce(new ApiError(status, undefined, {}));
  await open();
  await finishSpokenTurn();
  expect(screen.getByText(message)).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
});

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
  await finishSpokenTurn();
  expect(apiClient.stream).toHaveBeenCalledWith(
    '/copilot/messages/answer/speech?lang=en',
    expect.objectContaining({ headers: { Accept: 'audio/mpeg' } }),
  );
  expect(played).toEqual([1, 2]);
});

test('renders long multi-sentence reply without truncation and highlights the active spoken chunk', async () => {
  const part1 = 'Today your home used 12 kWh overall.';
  const part2 = 'The living room air conditioner ran for four hours this afternoon.';
  const fullText = `${part1} ${part2}`;
  returnTranscript('Summarise my usage');
  const multiStream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(
        new TextEncoder().encode(
          `event: meta\ndata: ${JSON.stringify({ conversation_id: 'thread-long', message_id: 'ans-long' })}\n\n`,
        ),
      );
      controller.enqueue(
        new TextEncoder().encode(`event: token\ndata: ${JSON.stringify({ text: fullText })}\n\n`),
      );
      controller.enqueue(
        new TextEncoder().encode(
          `event: done\ndata: ${JSON.stringify({
            message_id: 'ans-long',
            reply: {
              intent: 'usage',
              tier: 'measured',
              text: fullText,
              steps: [],
              sql: null,
              sources: [],
              widgets: [],
              followUps: [],
            },
          })}\n\n`,
        ),
      );
      controller.close();
    },
  });
  jest
    .mocked(apiClient.stream)
    .mockResolvedValueOnce({
      body: multiStream,
      headers: new Headers({ 'Content-Type': 'text/event-stream' }),
    } as Awaited<ReturnType<typeof apiClient.stream>>)
    .mockResolvedValueOnce(mp3(1) as Awaited<ReturnType<typeof apiClient.stream>>)
    .mockResolvedValueOnce(mp3(2) as Awaited<ReturnType<typeof apiClient.stream>>);

  const finishes: (() => void)[] = [];
  jest.mocked(createAudioPlayer).mockImplementation(() => {
    let update: (status: Partial<AudioStatus>) => void;
    return {
      addListener: (_event: string, listener: typeof update) => {
        update = listener;
        return { remove: () => {} };
      },
      play: () => {
        update({ playing: true });
        finishes.push(() => update({ didJustFinish: true }));
      },
      pause: () => {},
      remove: () => {},
    } as unknown as ReturnType<typeof createAudioPlayer>;
  });

  await open();
  await finishSpokenTurn();
  expect(screen.getByTestId('voice-spoken-chunk').props.children).toBe(part1);
  expect(screen.getByText(/The living room air conditioner/)).toBeTruthy();

  await act(async () => finishes[0]());
  await advance(0);
  expect(screen.getByTestId('voice-spoken-chunk').props.children).toBe(part2);

  await act(async () => finishes[1]());
  await advance(0);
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
  await finishSpokenTurn();
  expect(played).toEqual([2]);
});
