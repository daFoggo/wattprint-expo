import type { Action, ActionResult } from '@/features/copilot/actions/schemas';
import {
  CONFIRM_AT,
  confirmByVoice,
  isGarbage,
  type ConfirmDeps,
  type Verdict,
} from '@/features/copilot/voice/confirm-by-voice';

const action = (kind = 'create_watch'): Action => ({
  id: 'a1',
  kind,
  status: 'proposed',
  preview: { title: 'Alert over 1.000.000 đ' },
  expiresAt: Date.now() + 600_000,
});
const ok: ActionResult = { id: 'a1', status: 'succeeded', resources: ['watches'] };
const verdict = (label: Verdict['label'], confidence = 0.95, modifyHint?: string): Verdict => ({
  label,
  confidence,
  modifyHint,
});

function setup(over: Partial<ConfirmDeps> = {}) {
  const said: string[] = [];
  const deps = {
    say: jest.fn((key: string) => {
      said.push(key);
      return Promise.resolve();
    }),
    hear: jest.fn(() => Promise.resolve(new Uint8Array([1]))),
    transcribe: jest.fn(() => Promise.resolve('xác nhận')),
    mask: jest.fn((text: string) => text),
    classify: jest.fn(() => Promise.resolve(verdict('confirm'))),
    run: jest.fn((_op: 'confirm' | 'cancel') => Promise.resolve(ok)),
    setPhase: jest.fn(),
    ...over,
  } satisfies ConfirmDeps;
  return { deps, said };
}

const live = () => ({
  signal: new AbortController().signal,
  interrupt: new AbortController().signal,
  tapped: new AbortController().signal,
});

describe('confirmByVoice', () => {
  it('confirms a clear yes for an undoable kind and says it is done', async () => {
    const { deps, said } = setup();
    const out = await confirmByVoice(action(), deps, live());
    expect(out.kind).toBe('confirmed');
    expect(deps.run).toHaveBeenCalledTimes(1);
    expect(deps.run).toHaveBeenCalledWith('confirm');
    expect(said).toEqual(['ask', 'done']);
    expect(deps.setPhase).toHaveBeenCalledWith('confirming');
  });

  it('sends the masked transcript to the classifier', async () => {
    const { deps } = setup({
      transcribe: jest.fn(() => Promise.resolve('gọi 0912345678')),
      mask: jest.fn(() => 'gọi [số]'),
    });
    await confirmByVoice(action(), deps, live());
    expect(deps.classify).toHaveBeenCalledWith('gọi [số]', expect.anything());
  });

  it.each(['cancel_watch', 'stop_plan', 'alert_feedback', 'navigate'])(
    'never confirms %s by voice, even for a sure yes',
    async (kind) => {
      const { deps, said } = setup();
      const out = await confirmByVoice(action(kind), deps, live());
      expect(out.kind).toBe('left');
      expect(deps.run).not.toHaveBeenCalled();
      expect(deps.hear).not.toHaveBeenCalled();
      expect(said).toEqual(['tapAsk']);
    },
  );

  it('does not confirm below the threshold, and asks once more', async () => {
    const { deps, said } = setup({
      classify: jest.fn(() => Promise.resolve(verdict('confirm', CONFIRM_AT - 0.01))),
    });
    const out = await confirmByVoice(action(), deps, live());
    expect(deps.run).not.toHaveBeenCalled();
    expect(out.kind).toBe('left');
    expect(said).toEqual(['ask', 'askAgain', 'leave']);
  });

  it('sends needs_tap to the card', async () => {
    const { deps, said } = setup({
      classify: jest.fn(() => Promise.resolve(verdict('needs_tap'))),
    });
    const out = await confirmByVoice(action(), deps, live());
    expect(out.kind).toBe('left');
    expect(deps.run).not.toHaveBeenCalled();
    expect(said).toEqual(['ask', 'tap']);
  });

  it('cancels on cancel', async () => {
    const { deps, said } = setup({
      classify: jest.fn(() => Promise.resolve(verdict('cancel'))),
      run: jest.fn(() => Promise.resolve({ ...ok, status: 'cancelled' as const })),
    });
    const out = await confirmByVoice(action(), deps, live());
    expect(out.kind).toBe('cancelled');
    expect(deps.run).toHaveBeenCalledWith('cancel');
    expect(said).toEqual(['ask', 'cancelled']);
  });

  it('hands a modify to a new chat turn with the words, and runs nothing', async () => {
    const { deps } = setup({
      transcribe: jest.fn(() => Promise.resolve('make it 800k')),
      classify: jest.fn(() => Promise.resolve(verdict('modify', 0.9, '800k'))),
    });
    const out = await confirmByVoice(action(), deps, live());
    expect(out).toEqual({ kind: 'modify', text: 'make it 800k' });
    expect(deps.run).not.toHaveBeenCalled();
  });

  it('asks again once on unclear, then leaves the card', async () => {
    const { deps, said } = setup({
      classify: jest.fn(() => Promise.resolve(verdict('unclear', 0.4))),
    });
    const out = await confirmByVoice(action(), deps, live());
    expect(out.kind).toBe('left');
    expect(deps.hear).toHaveBeenCalledTimes(2);
    expect(said).toEqual(['ask', 'askAgain', 'leave']);
  });

  it('confirms on the second try after an unclear first one', async () => {
    const classify = jest
      .fn()
      .mockResolvedValueOnce(verdict('unclear'))
      .mockResolvedValueOnce(verdict('confirm'));
    const { deps } = setup({ classify });
    const out = await confirmByVoice(action(), deps, live());
    expect(out.kind).toBe('confirmed');
    expect(deps.run).toHaveBeenCalledTimes(1);
  });

  it.each(['', '   ', '...', '?!', '-'])(
    'treats the transcript %j as unclear without a classify call',
    async (text) => {
      const { deps } = setup({ transcribe: jest.fn(() => Promise.resolve(text)) });
      const out = await confirmByVoice(action(), deps, live());
      expect(out.kind).toBe('left');
      expect(deps.classify).not.toHaveBeenCalled();
      expect(deps.run).not.toHaveBeenCalled();
    },
  );

  it('treats a silent window as unclear without any network call', async () => {
    const { deps } = setup({ hear: jest.fn(() => Promise.resolve(undefined)) });
    const out = await confirmByVoice(action(), deps, live());
    expect(out.kind).toBe('left');
    expect(deps.transcribe).not.toHaveBeenCalled();
    expect(deps.classify).not.toHaveBeenCalled();
  });

  it('falls back to the card when classify fails (offline)', async () => {
    const { deps, said } = setup({ classify: jest.fn(() => Promise.reject(new Error('net'))) });
    const out = await confirmByVoice(action(), deps, live());
    expect(out.kind).toBe('left');
    expect(deps.run).not.toHaveBeenCalled();
    expect(said).toEqual(['ask', 'leave']);
  });

  it('falls back to the card when the transcript call fails', async () => {
    const { deps } = setup({ transcribe: jest.fn(() => Promise.reject(new Error('net'))) });
    expect((await confirmByVoice(action(), deps, live())).kind).toBe('left');
    expect(deps.run).not.toHaveBeenCalled();
  });

  it('says it did not work when the confirm call fails, and leaves the card', async () => {
    const { deps, said } = setup({ run: jest.fn(() => Promise.reject(new Error('net'))) });
    const out = await confirmByVoice(action(), deps, live());
    expect(out.kind).toBe('left');
    expect(said).toEqual(['ask', 'failed']);
  });

  it('says it did not work when the server reports a failed result', async () => {
    const { deps, said } = setup({
      run: jest.fn(() => Promise.resolve({ ...ok, status: 'failed' as const })),
    });
    expect((await confirmByVoice(action(), deps, live())).kind).toBe('left');
    expect(said).toEqual(['ask', 'failed']);
  });

  it('Interrupt while listening cancels the proposal', async () => {
    const interrupt = new AbortController();
    const { deps } = setup({
      hear: jest.fn((signal: AbortSignal) => {
        interrupt.abort();
        return new Promise<undefined>((resolve) => {
          if (signal.aborted) resolve(undefined);
          signal.addEventListener('abort', () => resolve(undefined));
        });
      }),
    });
    const out = await confirmByVoice(action(), deps, { ...live(), interrupt: interrupt.signal });
    expect(out.kind).toBe('cancelled');
    expect(deps.run).toHaveBeenCalledTimes(1);
    expect(deps.run).toHaveBeenCalledWith('cancel');
    expect(deps.transcribe).not.toHaveBeenCalled();
  });

  it('Interrupt while the card is being read stops the speech and leaves the card', async () => {
    const interrupt = new AbortController();
    const { deps } = setup({
      say: jest.fn((key: string, _t: string, signal: AbortSignal) => {
        if (key === 'ask') interrupt.abort();
        return Promise.resolve(void signal);
      }),
    });
    const out = await confirmByVoice(action(), deps, { ...live(), interrupt: interrupt.signal });
    expect(out.kind).toBe('left');
    expect(deps.run).not.toHaveBeenCalled();
    expect(deps.hear).not.toHaveBeenCalled();
  });

  it('a spoken cancel that fails says so and keeps the card', async () => {
    const { deps, said } = setup({
      classify: jest.fn(() => Promise.resolve(verdict('cancel'))),
      run: jest.fn(() => Promise.reject(new Error('409'))),
    });
    const out = await confirmByVoice(action(), deps, live());
    expect(out.kind).toBe('left');
    expect(said).toEqual(['ask', 'failed']);
  });

  it('an Interrupt cancel that fails leaves the card instead of reporting it cancelled', async () => {
    const interrupt = new AbortController();
    const { deps } = setup({
      hear: jest.fn((signal: AbortSignal) => {
        interrupt.abort();
        return new Promise<undefined>((resolve) => {
          if (signal.aborted) resolve(undefined);
          signal.addEventListener('abort', () => resolve(undefined));
        });
      }),
      run: jest.fn(() => Promise.reject(new Error('409'))),
    });
    const out = await confirmByVoice(action(), deps, { ...live(), interrupt: interrupt.signal });
    expect(out.kind).toBe('left');
  });

  it('a tap on the card ends the voice flow without running anything itself', async () => {
    const tapped = new AbortController();
    const { deps } = setup({
      hear: jest.fn(() => {
        tapped.abort();
        return Promise.resolve(new Uint8Array([1]));
      }),
    });
    const out = await confirmByVoice(action(), deps, { ...live(), tapped: tapped.signal });
    expect(out.kind).toBe('left');
    expect(deps.run).not.toHaveBeenCalled();
    expect(deps.classify).not.toHaveBeenCalled();
  });

  it('a stopped session runs nothing and says nothing more', async () => {
    const session = new AbortController();
    const { deps, said } = setup({
      hear: jest.fn(() => {
        session.abort();
        return Promise.resolve(new Uint8Array([1]));
      }),
    });
    const out = await confirmByVoice(action(), deps, { ...live(), signal: session.signal });
    expect(out.kind).toBe('stopped');
    expect(deps.run).not.toHaveBeenCalled();
    expect(said).toEqual(['ask']);
  });

  it('removes its abort listeners and leaves no timer behind', async () => {
    jest.useFakeTimers();
    const session = new AbortController();
    const add = jest.spyOn(session.signal, 'addEventListener');
    const remove = jest.spyOn(session.signal, 'removeEventListener');
    const { deps } = setup();
    await confirmByVoice(action(), deps, { ...live(), signal: session.signal });
    expect(add.mock.calls.length).toBeGreaterThan(0);
    expect(remove.mock.calls.length).toBe(add.mock.calls.length);
    expect(jest.getTimerCount()).toBe(0);
    jest.useRealTimers();
  });
});

describe('backchannel', () => {
  it('records only after the sentence has fully ended, so "ok" over Wappi is never heard', async () => {
    const order: string[] = [];
    let finishSaying = () => {};
    const { deps } = setup({
      say: jest.fn(() => {
        if (order.length) return Promise.resolve();
        return new Promise<void>((resolve) => {
          order.push('say start');
          finishSaying = () => {
            order.push('say end');
            resolve();
          };
        });
      }),
      hear: jest.fn(() => {
        order.push('hear');
        return Promise.resolve(undefined);
      }),
    });
    const flow = confirmByVoice(action(), deps, live());
    await Promise.resolve();
    expect(deps.hear).not.toHaveBeenCalled();
    finishSaying();
    await new Promise((r) => setImmediate(r));
    expect(order.slice(0, 3)).toEqual(['say start', 'say end', 'hear']);
    await flow;
  });
});

describe('isGarbage', () => {
  it('rejects text with no letter or digit', () => {
    expect(isGarbage('')).toBe(true);
    expect(isGarbage(' . ')).toBe(true);
    expect(isGarbage('ừ')).toBe(false);
    expect(isGarbage('对')).toBe(false);
    expect(isGarbage('ok')).toBe(false);
  });
});
