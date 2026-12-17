const firstMin = 20;
const restMin = 60;
const maxSpeech = 1500;

export function cutSpeech(text: string, from: number, already: number, final = false) {
  const chunks: string[] = [];
  let start = from;
  for (let i = from; i < text.length; i++) {
    const char = text[i];
    const next = text[i + 1];
    const stop = char === '\n' || ('.!?…'.includes(char) && (next ? /\s/.test(next) : final));
    const min = already + chunks.length === 0 ? firstMin : restMin;
    const length = i + 1 - start;
    if (length < maxSpeech && (!stop || text.slice(start, i + 1).trim().length < min)) continue;

    let end = i + 1;
    if (length === maxSpeech && !stop) {
      const space = text.slice(start, end).search(/\s\S*$/);
      if (space >= min) end = start + space + 1;
      else if (next && /[\uDC00-\uDFFF]/u.test(next)) end--;
    }
    const chunk = text.slice(start, end).trim();
    if (chunk) chunks.push(chunk);
    start = end;
    i = end - 1;
  }
  if (final) {
    const rest = text.slice(start).trim();
    if (rest) chunks.push(rest);
    start = text.length;
  }
  return { chunks, at: start };
}

export function createSpeechQueue<Audio>(
  speak: (text: string, signal: AbortSignal) => Promise<Audio>,
  play: (audio: Audio, signal: AbortSignal, chunk?: string) => Promise<void>,
  control: AbortController,
) {
  const { signal } = control;
  let cut = 0;
  let sent = 0;
  let latest = '';
  let ended = false;
  let tail = Promise.resolve();

  function push(text: string, final = false) {
    if (signal.aborted) return;
    const next = cutSpeech(text, cut, sent, final);
    cut = next.at;
    for (const chunk of next.chunks) {
      sent++;
      // Request now, but wait to play until the previous file has finished.
      // One more try: a single failed request must not silence the rest of the answer.
      const ask = () => speak(chunk, signal);
      const reply = ask()
        .catch(() => (signal.aborted ? Promise.reject() : ask()))
        .then(
          (audio) => ({ audio }),
          () => null,
        );
      tail = tail.then(async () => {
        if (signal.aborted) return;
        try {
          const result = await reply;
          if (!result || signal.aborted) {
            control.abort();
            return;
          }
          await play(result.audio, signal, chunk);
        } catch {
          control.abort();
        }
      });
    }
  }

  return {
    feed(text: string) {
      if (ended) return;
      latest = text;
      push(text);
    },
    end() {
      if (!ended) {
        ended = true;
        push(latest, true);
      }
      return tail;
    },
  };
}

// The mic ramps up for ~250 ms after start (first valid samples read 6-10 dB low), so the floor is read after it.
const CALIBRATION_START_MS = 250;
const CALIBRATION_MS = 600;
const DEFAULT_FLOOR_DBFS = -52;
const FLOOR_MIN_DBFS = -65;
const FLOOR_MAX_DBFS = -26;
const AMBIENT_CAP_DBFS = -24;
// shortcut: +10 dB margin on the floor, clamped to [-42..-18]; checked in a quiet room and a -45 dBFS steady room on the Pixel 8a, retune if a louder room misfires
const SPEECH_MIN_DBFS = -42;
const SPEECH_MAX_DBFS = -18;
const SPEECH_MARGIN_DB = 10;
const HYSTERESIS_DB = 5;
const MIN_ONSET_TICKS = 3;
const SILENCE_SUBMIT_MS = 700;
const WAIT_FOR_SPEECH_MS = 15_000;
const MAX_TURN_MS = 30_000;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export type SpeechSample = {
  decision?: 'submit' | 'discard';
  level: number;
};

/** A short reply window (a confirmation) passes its own limits. */
export function createSpeechDetector({
  waitMs = WAIT_FOR_SPEECH_MS,
  maxTurnMs = MAX_TURN_MS,
}: { waitMs?: number; maxTurnMs?: number } = {}) {
  let floorMin = Infinity;
  let consecutiveSpeech = 0;
  let heardSpeech = false;
  let lastSpeechAt: number | undefined;
  let level = 0;

  return {
    sample(metering: number | undefined, elapsed: number): SpeechSample {
      const db = metering ?? -Infinity;
      const validDb = Number.isFinite(db) && db > -159;
      if (
        elapsed >= CALIBRATION_START_MS &&
        elapsed <= CALIBRATION_MS &&
        validDb &&
        db <= AMBIENT_CAP_DBFS
      ) {
        floorMin = Math.min(floorMin, db);
      }
      const floor = clamp(
        Number.isFinite(floorMin) ? floorMin : DEFAULT_FLOOR_DBFS,
        FLOOR_MIN_DBFS,
        FLOOR_MAX_DBFS,
      );
      const speechThreshold = clamp(floor + SPEECH_MARGIN_DB, SPEECH_MIN_DBFS, SPEECH_MAX_DBFS);
      const quietThreshold = speechThreshold - HYSTERESIS_DB;

      const raw = validDb ? clamp((db - quietThreshold) / (-10 - quietThreshold), 0, 1) : 0;
      level = raw > level ? level + (raw - level) * 0.55 : level * 0.72;
      if (level < 0.01) level = 0;

      if (validDb && db >= speechThreshold) {
        consecutiveSpeech += 1;
        if (heardSpeech || consecutiveSpeech >= MIN_ONSET_TICKS) {
          heardSpeech = true;
          lastSpeechAt = elapsed;
        }
      } else {
        consecutiveSpeech = 0;
        if (heardSpeech && validDb && db >= quietThreshold) {
          lastSpeechAt = elapsed;
        }
      }

      let decision: 'submit' | 'discard' | undefined;
      if (lastSpeechAt === undefined) {
        if (elapsed >= waitMs) decision = 'discard';
      } else if (elapsed >= maxTurnMs || elapsed - lastSpeechAt >= SILENCE_SUBMIT_MS) {
        decision = 'submit';
      }

      return { decision, level };
    },
  };
}
