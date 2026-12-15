import { createSpeechQueue, cutSpeech, speechEnd } from '@/features/copilot/voice/live-speech';

const first = 'Today you used 1.250.000 Wh.';
const second = 'The living room air conditioner used the most electricity during this period.';

test('cuts completed sentences without splitting a number and flushes the tail', () => {
  expect(cutSpeech(first, 0, 0).chunks).toEqual([]);
  const result = cutSpeech(first + ' Yes.', 0, 0);
  expect(result.chunks).toEqual([first]);
  expect(cutSpeech(first + ' Yes.', result.at, 1, true).chunks).toEqual(['Yes.']);
});

test('cuts long unpunctuated text within the request character limit', () => {
  const text = 'x'.repeat(3_200);
  const result = cutSpeech(text, 0, 0, true);
  expect(result.chunks.map((chunk) => chunk.length)).toEqual([1500, 1500, 200]);
  expect(result.chunks.join('')).toBe(text);
});

test('requests sentences in parallel and plays them in text order', async () => {
  let deliverFirst!: (audio: string) => void;
  const firstAudio = new Promise<string>((resolve) => {
    deliverFirst = resolve;
  });
  const requested: string[] = [];
  const played: string[] = [];
  const queue = createSpeechQueue(
    (text) => {
      requested.push(text);
      return text === first ? firstAudio : Promise.resolve(text);
    },
    async (audio) => {
      played.push(audio);
    },
    new AbortController(),
  );

  queue.feed(first + ' ' + second + ' ');
  expect(requested).toEqual([first, second]);
  expect(played).toEqual([]);
  deliverFirst(first);
  await queue.end();
  expect(played).toEqual([first, second]);
});

test('cancels remaining requests if the first chunk fails', async () => {
  const control = new AbortController();
  const played: string[] = [];
  const queue = createSpeechQueue(
    async (text) => {
      if (text === first) throw new Error('Failed to synthesize');
      return text;
    },
    async (audio) => {
      played.push(audio);
    },
    control,
  );
  queue.feed(first + ' ' + second + ' ');
  await queue.end();
  expect(control.signal.aborted).toBe(true);
  expect(played).toEqual([]);
});

test('a cancelled turn never plays a late response', async () => {
  const control = new AbortController();
  const played: string[] = [];
  const queue = createSpeechQueue(
    async (text) => text,
    async (audio) => {
      played.push(audio);
    },
    control,
  );
  queue.feed(first + ' ');
  control.abort();
  await queue.end();
  expect(played).toEqual([]);
});

test('ends a spoken turn after 700 ms of quiet', () => {
  expect(speechEnd(2_000, 1_301)).toBeUndefined();
  expect(speechEnd(2_000, 1_300)).toBe('submit');
});

test('waits up to 15 seconds for speech', () => {
  expect(speechEnd(14_999)).toBeUndefined();
  expect(speechEnd(15_000)).toBe('discard');
});

test('submits automatically at the 30 second turn cap even if speech continues', () => {
  expect(speechEnd(29_999, 29_800)).toBeUndefined();
  expect(speechEnd(30_000, 29_800)).toBe('submit');
});

test('asks once more for a part that failed, so the rest of the answer is not silent', async () => {
  let failed = false;
  const played: string[] = [];
  const control = new AbortController();
  const queue = createSpeechQueue(
    async (text) => {
      if (text === second && !failed) {
        failed = true;
        throw new Error('Failed to synthesize');
      }
      return text;
    },
    async (audio) => {
      played.push(audio);
    },
    control,
  );
  queue.feed(first + ' ' + second + ' ');
  await queue.end();
  expect(played).toEqual([first, second]);
  expect(control.signal.aborted).toBe(false);
});
