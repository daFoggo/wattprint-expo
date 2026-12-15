import { z } from 'zod';

import { readSseEvents, type RawSseEvent } from '@/lib/sse';

const streamOf = (...chunks: Uint8Array[]) =>
  new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(chunk);
      controller.close();
    },
  });

const textStream = (...pieces: string[]) => {
  const encoder = new TextEncoder();
  return streamOf(...pieces.map((p) => encoder.encode(p)));
};

const eventSchema = z.discriminatedUnion('event', [
  z.object({ event: z.literal('token'), data: z.object({ text: z.string() }) }),
  z.object({
    event: z.literal('step'),
    data: z.object({ label: z.string(), detail: z.string() }),
  }),
]);

const parseEvent = (raw: RawSseEvent) => eventSchema.parse(raw);

describe('readSseEvents', () => {
  it('parses events split across chunk boundaries and skips comments', async () => {
    const events = [];
    const body = textStream(
      ': ping\n\nev',
      'ent: token\nda',
      'ta: {"text": "Kỳ "}\n\nevent: token\ndata: {"text": "này"}\n',
      '\nevent: step\ndata: {"label": "a", "detail": "b"}\n\n',
    );
    for await (const e of readSseEvents(body, parseEvent)) {
      events.push(e);
    }
    expect(events).toEqual([
      { event: 'token', data: { text: 'Kỳ ' } },
      { event: 'token', data: { text: 'này' } },
      { event: 'step', data: { label: 'a', detail: 'b' } },
    ]);
  });

  it('reassembles a multibyte UTF-8 character split across chunks', async () => {
    const payload = 'event: token\ndata: {"text": "Điện kỳ này ⚡"}\n\n';
    const bytes = new TextEncoder().encode(payload);
    // Split inside 'Đ' (2 bytes: C4 90), inside 'ệ' (3 bytes: E1 BB 87), and inside '⚡' (3 bytes: E2 9A A1).
    const idxD = bytes.indexOf(0xc4);
    const idxE = bytes.indexOf(0xe1);
    const idxBolt = bytes.indexOf(0xe2);
    expect(idxD).toBeGreaterThan(0);
    expect(idxE).toBeGreaterThan(idxD);
    expect(idxBolt).toBeGreaterThan(idxE);

    const body = streamOf(
      bytes.slice(0, idxD + 1),
      bytes.slice(idxD + 1, idxE + 1),
      bytes.slice(idxE + 1, idxBolt + 2),
      bytes.slice(idxBolt + 2),
    );
    const events = [];
    for await (const e of readSseEvents(body, parseEvent)) {
      events.push(e);
    }
    expect(events).toEqual([{ event: 'token', data: { text: 'Điện kỳ này ⚡' } }]);
  });

  it('handles CRLF separators even when CR and LF arrive in separate chunks', async () => {
    const body = textStream('event: token\r', '\ndata: {"text": "ok"}\r', '\n\r', '\n');
    const events = [];
    for await (const e of readSseEvents(body, parseEvent)) {
      events.push(e);
    }
    expect(events).toEqual([{ event: 'token', data: { text: 'ok' } }]);
  });

  it('joins multiple data lines in one event block and ignores incomplete blocks', async () => {
    const body = textStream(
      'event: only-event\n\n',
      'data: {"text": "no-event"}\n\n',
      'event: token\ndata: {\ndata:   "text": "multi"\ndata: }\n\n',
      'event: token\ndata: {"text": "truncated-no-blank-line"}',
    );
    const events = [];
    for await (const e of readSseEvents(body, parseEvent)) {
      events.push(e);
    }
    expect(events).toEqual([{ event: 'token', data: { text: 'multi' } }]);
  });

  it('fails loudly when the parser rejects an event or data is not valid JSON', async () => {
    const read = async (body: ReadableStream<Uint8Array>) => {
      for await (const _ of readSseEvents(body, parseEvent)) {
        void _;
      }
    };
    await expect(read(textStream('event: token\ndata: {"txt": 1}\n\n'))).rejects.toThrow();
    await expect(read(textStream('event: token\ndata: not-json\n\n'))).rejects.toThrow();
  });

  it('releases the reader lock when the consumer stops early', async () => {
    const body = textStream(
      'event: token\ndata: {"text": "first"}\n\n',
      'event: token\ndata: {"text": "second"}\n\n',
    );
    const seen = [];
    for await (const e of readSseEvents(body, parseEvent)) {
      seen.push(e);
      break;
    }
    expect(seen).toEqual([{ event: 'token', data: { text: 'first' } }]);
    expect(body.locked).toBe(false);
  });
});
