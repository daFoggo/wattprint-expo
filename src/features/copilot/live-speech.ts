const firstMin = 20;
const restMin = 60;
export const maxSpeech = 1500;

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
  play: (audio: Audio, signal: AbortSignal) => Promise<void>,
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
          await play(result.audio, signal);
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

export function speechEnd(elapsed: number, lastSpeechAt?: number) {
  if (lastSpeechAt === undefined) return elapsed >= 15_000 ? 'discard' : undefined;
  if (elapsed >= 30_000) return 'submit';
  return elapsed - lastSpeechAt >= 700 ? 'submit' : undefined;
}
