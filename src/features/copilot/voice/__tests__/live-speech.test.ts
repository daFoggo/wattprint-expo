import {
  createSpeechDetector,
  createSpeechQueue,
  cutSpeech,
} from '@/features/copilot/voice/live-speech';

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
  const playedChunks: string[] = [];
  const queue = createSpeechQueue(
    (text) => {
      requested.push(text);
      return text === first ? firstAudio : Promise.resolve(text);
    },
    async (audio, _signal, chunk) => {
      played.push(audio);
      if (chunk) playedChunks.push(chunk);
    },
    new AbortController(),
  );

  queue.feed(first + ' ' + second + ' ');
  expect(requested).toEqual([first, second]);
  expect(played).toEqual([]);
  deliverFirst(first);
  await queue.end();
  expect(played).toEqual([first, second]);
  expect(playedChunks).toEqual([first, second]);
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

test('calibrates ambient noise, requires 3 consecutive ticks, and submits after 700 ms quiet', () => {
  const detector = createSpeechDetector();
  // Ambient noise around -38 dBFS during the first 200 ms raises threshold to -28 dBFS.
  expect(detector.sample(-160, 0).decision).toBeUndefined();
  expect(detector.sample(-38, 50).decision).toBeUndefined();
  expect(detector.sample(-38, 100).decision).toBeUndefined();
  expect(detector.sample(-38, 150).decision).toBeUndefined();
  expect(detector.sample(-38, 200).decision).toBeUndefined();
  // Single cough/click spike (< 3 consecutive ticks) never locks in speech.
  expect(detector.sample(-15, 250).decision).toBeUndefined();
  expect(detector.sample(-38, 300).decision).toBeUndefined();
  // Steady speech for 3 consecutive ticks engages; hysteresis (-33 dBFS) keeps it open until quiet.
  expect(detector.sample(-20, 400).decision).toBeUndefined();
  expect(detector.sample(-20, 450).decision).toBeUndefined();
  const onset = detector.sample(-20, 500);
  expect(onset.decision).toBeUndefined();
  expect(onset.level).toBeGreaterThan(0);
  expect(detector.sample(-31, 600).decision).toBeUndefined();
  expect(detector.sample(-38, 1_299).decision).toBeUndefined();
  expect(detector.sample(-38, 1_300).decision).toBe('submit');
});

test('waits up to 15 seconds for real speech even with ambient noise or transient spikes', () => {
  const detector = createSpeechDetector();
  for (let t = 50; t <= 200; t += 50) detector.sample(-40, t);
  // Two-tick burst is ignored and must not defeat the 15 s discard timeout.
  detector.sample(-18, 500);
  detector.sample(-18, 550);
  expect(detector.sample(-40, 14_999).decision).toBeUndefined();
  expect(detector.sample(-40, 15_000).decision).toBe('discard');
});

test('submits automatically at the 30 second turn cap even if speech continues', () => {
  const detector = createSpeechDetector();
  expect(detector.sample(-20, 50).decision).toBeUndefined();
  expect(detector.sample(-20, 100).decision).toBeUndefined();
  expect(detector.sample(-20, 150).decision).toBeUndefined();
  expect(detector.sample(-20, 29_999).decision).toBeUndefined();
  expect(detector.sample(-20, 30_000).decision).toBe('submit');
});

test('single loud tick after a brief pause refreshes speech once onset occurred', () => {
  const detector = createSpeechDetector();
  for (let t = 50; t <= 200; t += 50) detector.sample(-55, t);
  // Engage speech (floor -55 -> speechThreshold -42, quietThreshold -47).
  expect(detector.sample(-25, 250).decision).toBeUndefined();
  expect(detector.sample(-25, 300).decision).toBeUndefined();
  expect(detector.sample(-25, 350).decision).toBeUndefined();
  // Brief dip below quietThreshold (-60), then a single word tick at 800 ms.
  expect(detector.sample(-60, 750).decision).toBeUndefined();
  expect(detector.sample(-25, 800).decision).toBeUndefined();
  // Would have submitted at 1050 ms (350 + 700) without the single-tick refresh at 800 ms.
  expect(detector.sample(-60, 1_050).decision).toBeUndefined();
  expect(detector.sample(-60, 1_499).decision).toBeUndefined();
  expect(detector.sample(-60, 1_500).decision).toBe('submit');
});

test('uses the minimum calibration sample so an early soft syllable does not skew the floor', () => {
  const detector = createSpeechDetector();
  expect(detector.sample(-50, 50).decision).toBeUndefined();
  expect(detector.sample(-50, 100).decision).toBeUndefined();
  // One early soft syllable (-28 dBFS) during calibration must not lift the floor above -50.
  expect(detector.sample(-28, 150).decision).toBeUndefined();
  expect(detector.sample(-50, 200).decision).toBeUndefined();

  // Floor -50 -> speechThreshold -42: later -36 dBFS speech triggers onset and submits after 700 ms quiet.
  expect(detector.sample(-36, 300).decision).toBeUndefined();
  expect(detector.sample(-36, 350).decision).toBeUndefined();
  expect(detector.sample(-36, 400).decision).toBeUndefined();
  expect(detector.sample(-50, 1_099).decision).toBeUndefined();
  expect(detector.sample(-50, 1_100).decision).toBe('submit');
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
