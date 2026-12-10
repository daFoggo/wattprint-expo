export type RawSseEvent = { event: string; data: unknown };

/**
 * Server-sent events of a fetch body, parsed via the caller's parser:
 * `event:` and `data:` lines, a blank line ends one, `:` comment lines are skipped.
 */
export async function* readSseEvents<T>(
  body: ReadableStream<Uint8Array>,
  parse: (raw: RawSseEvent) => T,
): AsyncGenerator<T> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) {
        return;
      }
      buffer = (buffer + decoder.decode(value, { stream: true })).replace(/\r\n/g, '\n');

      let end: number;
      while ((end = buffer.indexOf('\n\n')) >= 0) {
        const block = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);

        let event: string | undefined;
        const dataLines: string[] = [];
        for (const line of block.split('\n')) {
          if (line.startsWith(':')) continue;
          const colon = line.indexOf(':');
          if (colon < 0) continue;
          const field = line.slice(0, colon);
          const rawValue = line.slice(colon + 1);
          const val = rawValue.startsWith(' ') ? rawValue.slice(1) : rawValue;
          if (field === 'event') event = val;
          else if (field === 'data') dataLines.push(val);
        }

        if (!event || dataLines.length === 0) continue;
        yield parse({ event, data: JSON.parse(dataLines.join('\n')) });
      }
    }
  } finally {
    reader.releaseLock();
  }
}
