import type { Action, ActionResult } from '@/features/copilot/actions/schemas';

/** A `confirm` below this confidence is treated as unclear: the card stays for a tap. */
export const CONFIRM_AT = 0.8;
/** How long after Wappi stops talking a spoken reply may begin (the recording ends on silence). */
export const REPLY_WINDOW_MS = 4_000;
/** A reply is a few words; a longer take is noise or a monologue. */
export const REPLY_MAX_MS = 10_000;

/**
 * Proposals a spoken yes may run (spec D3). Mirrors `KINDS[...].undoable` on the server, which also
 * downgrades the label; the client keeps its own gate so a wrong label can never run a delete.
 */
const VOICE_UNDOABLE: ReadonlySet<string> = new Set([
  'create_watch',
  'set_notification_preference',
  'start_plan',
]);

export type Verdict = {
  label: 'confirm' | 'cancel' | 'modify' | 'unclear' | 'needs_tap';
  confidence: number;
  modifyHint?: string | null;
};

export type Say = 'ask' | 'askAgain' | 'tapAsk' | 'tap' | 'leave' | 'done' | 'cancelled' | 'failed';

export type ConfirmDeps = {
  /** Speaks a templated sentence (`title` is the server preview title). */
  say: (key: Say, title: string, signal: AbortSignal) => Promise<void>;
  /** Records one short reply; `undefined` when nobody spoke inside the window. */
  hear: (signal: AbortSignal) => Promise<Uint8Array<ArrayBuffer> | undefined>;
  transcribe: (audio: Uint8Array<ArrayBuffer>, signal: AbortSignal) => Promise<string>;
  mask: (text: string) => string;
  classify: (transcript: string, signal: AbortSignal) => Promise<Verdict>;
  run: (op: 'confirm' | 'cancel') => Promise<ActionResult>;
  setPhase: (phase: 'speaking' | 'confirming' | 'thinking') => void;
};

export type ConfirmOutcome =
  { kind: 'confirmed' | 'cancelled' | 'left' | 'stopped' } | { kind: 'modify'; text: string };

/** No letter or digit in any script: silence, breath or punctuation from the recogniser. */
export const isGarbage = (text: string) => !/[\p{L}\p{N}]/u.test(text);

/**
 * The spoken half of a proposal (spec D2, D3, D4b): read the card, listen once for a short reply,
 * ask once more if it was unclear, then leave the card for a tap. Nothing here decides alone: a
 * spoken `confirm` runs only for an undoable kind at or above `CONFIRM_AT`.
 *
 * `signal` stops the session; `interrupt` is the Interrupt button (Cancel while Wappi listens for
 * the reply, only a stop of the speech while she is still reading the card); `tapped` means the
 * user took over on the card.
 */
export async function confirmByVoice(
  action: Action,
  deps: ConfirmDeps,
  ctl: { signal: AbortSignal; interrupt: AbortSignal; tapped: AbortSignal },
): Promise<ConfirmOutcome> {
  const local = new AbortController();
  const sources = [ctl.signal, ctl.interrupt, ctl.tapped];
  const abort = () => local.abort();
  for (const source of sources) source.addEventListener('abort', abort, { once: true });
  if (sources.some((source) => source.aborted)) abort();
  try {
    return await converse(action, deps, ctl, local.signal);
  } finally {
    for (const source of sources) source.removeEventListener('abort', abort);
  }
}

async function converse(
  action: Action,
  deps: ConfirmDeps,
  ctl: { signal: AbortSignal; interrupt: AbortSignal; tapped: AbortSignal },
  signal: AbortSignal,
): Promise<ConfirmOutcome> {
  const title = action.preview.title;
  // Interrupt means Cancel only once the card has been read and Wappi is listening.
  let stage: 'say' | 'hear' | 'other' = 'other';
  let cancelOnInterrupt = false;
  const markInterrupt = () => {
    cancelOnInterrupt = stage === 'hear';
  };
  ctl.interrupt.addEventListener('abort', markInterrupt, { once: true });
  try {
    return await run();
  } finally {
    ctl.interrupt.removeEventListener('abort', markInterrupt);
  }

  async function run(): Promise<ConfirmOutcome> {
    /** What an abort means, in priority order; `undefined` while the flow may go on. */
    const ended = async (): Promise<ConfirmOutcome | undefined> => {
      if (ctl.signal.aborted) return { kind: 'stopped' };
      if (ctl.interrupt.aborted) {
        if (!cancelOnInterrupt) return { kind: 'left' };
        const result = await deps.run('cancel').catch(() => undefined);
        return { kind: result ? 'cancelled' : 'left' };
      }
      if (ctl.tapped.aborted) return { kind: 'left' };
    };
    const say = async (key: Say) => {
      deps.setPhase('speaking');
      stage = 'say';
      await deps.say(key, title, signal).catch(() => undefined);
      stage = 'other';
    };
    const leave = async (key: Say): Promise<ConfirmOutcome> => {
      await say(key);
      return (await ended()) ?? { kind: 'left' };
    };

    if (!VOICE_UNDOABLE.has(action.kind)) return leave('tapAsk');

    for (let attempt = 0; attempt < 2; attempt++) {
      await say(attempt ? 'askAgain' : 'ask');
      let out = await ended();
      if (out) return out;

      // Recording starts only now, after the sentence has fully ended: whatever was said over
      // Wappi ("ok", "ừ") was never recorded, so it cannot answer the card.
      deps.setPhase('confirming');
      stage = 'hear';
      const audio = await deps.hear(signal).finally(() => (stage = 'other'));
      out = await ended();
      if (out) return out;

      let verdict: Verdict | undefined;
      if (audio) {
        deps.setPhase('thinking');
        try {
          const heard = (await deps.transcribe(audio, signal)).trim();
          if (!isGarbage(heard)) {
            const text = deps.mask(heard);
            verdict = await deps.classify(text, signal);
            out = await ended();
            if (out) return out;
            const result = await act(verdict, text, deps, say);
            if (result) return result;
          }
        } catch {
          out = await ended();
          return out ?? leave('leave');
        }
      }
      out = await ended();
      if (out) return out;
    }
    return leave('leave');
  }
}

/** The outcome for a label that settles the card, or `undefined` for unclear (ask again). */
async function act(
  verdict: Verdict,
  text: string,
  deps: ConfirmDeps,
  say: (key: Say) => Promise<void>,
): Promise<ConfirmOutcome | undefined> {
  switch (verdict.label) {
    case 'confirm': {
      if (verdict.confidence < CONFIRM_AT) return undefined;
      deps.setPhase('thinking');
      const result = await deps.run('confirm').catch(() => undefined);
      if (result?.status === 'succeeded') {
        await say('done');
        return { kind: 'confirmed' };
      }
      await say('failed');
      return { kind: 'left' };
    }
    case 'cancel':
      deps.setPhase('thinking');
      if (await deps.run('cancel').catch(() => undefined)) {
        await say('cancelled');
        return { kind: 'cancelled' };
      }
      await say('failed');
      return { kind: 'left' };
    case 'modify':
      return { kind: 'modify', text };
    case 'needs_tap':
      await say('tap');
      return { kind: 'left' };
    case 'unclear':
      return undefined;
  }
}
