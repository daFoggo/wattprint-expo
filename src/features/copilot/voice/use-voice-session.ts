import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSharedValue } from 'react-native-reanimated';

import type { Action, ActionOp, ActionResult, UiCommand } from '@/features/copilot/actions/schemas';
import { classifyReply, speakPart, streamChat, transcribe } from '@/features/copilot/api';
import { applyUiCommand } from '@/features/copilot/actions/ui-command';
import { answerState } from '@/features/copilot/chat/moods';
import { redactPersonalData } from '@/features/copilot/chat/privacy';
import { applyEvent } from '@/features/copilot/chat/stream';
import { copilotKeys } from '@/features/copilot/queries';
import type { AssistantMessage, ChatEvent } from '@/features/copilot/schemas';
import { ensureRecordingPermission, playMp3, recordAudio } from '@/features/copilot/voice/audio';
import {
  confirmByVoice,
  REPLY_MAX_MS,
  REPLY_WINDOW_MS,
} from '@/features/copilot/voice/confirm-by-voice';
import { createSpeechDetector } from '@/features/copilot/voice/live-speech';
import { useVoiceTask } from '@/features/copilot/voice/use-voice-task';
import { VoiceError, type VoiceIssue } from '@/features/copilot/voice/voice-errors';
import { applyResult } from '@/features/copilot/hooks/use-action-mutations';
import { selectCopilotActiveId, useCopilotThreadStore } from '@/stores/copilot-thread-store';

import { createAnswerPlayback } from './answer-playback';

export type VoicePhase = 'idle' | 'starting' | 'listening' | 'thinking' | 'speaking' | 'confirming';

/** What the session needs to run a card: the app wires the request and the cache refresh. */
export type RunAction = (
  id: string,
  threadId: string | null,
  op: ActionOp,
) => Promise<ActionResult>;

/** Voice can render a card, so it tells the server it can (spec D8). */
const CAPABILITIES = ['actions_v1'] as const;

const MAX_EMPTY_RETRIES = 3;
const ECHO_COOLDOWN_MS = 350;

const emptyAnswer: AssistantMessage = {
  role: 'assistant',
  id: '',
  phase: 'thinking',
  text: '',
  steps: [],
  feedback: null,
};

function waitAbortable(ms: number, signal: AbortSignal) {
  if (signal.aborted) return Promise.resolve();
  return new Promise<void>((resolve) => {
    const onAbort = () => {
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

function nextOrInterrupt(
  pending: Promise<IteratorResult<ChatEvent>>,
  interruptSignal: AbortSignal,
): Promise<IteratorResult<ChatEvent> | 'interrupted'> {
  if (interruptSignal.aborted) return Promise.resolve('interrupted');
  return new Promise((resolve, reject) => {
    let settled = false;
    const onAbort = () => {
      if (!settled) {
        settled = true;
        resolve('interrupted');
      }
    };
    interruptSignal.addEventListener('abort', onAbort, { once: true });
    pending.then(
      (step) => {
        interruptSignal.removeEventListener('abort', onAbort);
        if (!settled) {
          settled = true;
          resolve(step);
        }
      },
      (error) => {
        interruptSignal.removeEventListener('abort', onAbort);
        if (!settled) {
          settled = true;
          reject(error);
        }
      },
    );
  });
}

export function useVoiceSession(
  homeId: string,
  initialId: string | undefined,
  lang: 'en' | 'vi',
  requestConsent: () => void,
  runAction: RunAction,
) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const voice = useVoiceTask();
  const [phase, setPhase] = useState<VoicePhase>('idle');
  const [line, setLine] = useState('');
  const [spokenChunk, setSpokenChunk] = useState('');
  const [waiting, setWaiting] = useState(false);
  const [issue, setIssue] = useState<VoiceIssue>();
  const [mood, setMood] = useState<string>();
  const [proposal, setProposal] = useState<Action>();
  const [cardBusy, setCardBusy] = useState<ActionOp>();
  // The server stores a proposal just before `done`: a confirm or cancel sent earlier finds nothing.
  const [cardReady, setCardReady] = useState(false);
  const [cardFailed, setCardFailed] = useState(false);
  const level = useSharedValue(0);
  const phaseRef = useRef<VoicePhase>('idle');
  const requestConsentRef = useRef(requestConsent);
  useEffect(() => {
    requestConsentRef.current = requestConsent;
  }, [requestConsent]);
  // The same open chat as the text screen: a turn started here shows there on return.
  const conversation = useRef(
    initialId ?? selectCopilotActiveId(homeId)(useCopilotThreadStore.getState()),
  );
  const submitNow = useRef(false);
  const speaking = useRef<AbortController | null>(null);
  const turnInterruptRef = useRef<AbortController | null>(null);
  const interrupted = useRef(false);
  const confirmCtl = useRef<{ interrupt: AbortController; tapped: AbortController } | null>(null);
  const runActionRef = useRef(runAction);
  useEffect(() => {
    runActionRef.current = runAction;
  }, [runAction]);

  const setPhaseState = useCallback((next: VoicePhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const speakTurn = useCallback(
    async (question: string, signal: AbortSignal): Promise<Action | undefined> => {
      const speech = new AbortController();
      const turnInterrupt = new AbortController();
      interrupted.current = false;
      speaking.current = speech;
      turnInterruptRef.current = turnInterrupt;
      const stopSpeech = () => speech.abort();
      signal.addEventListener('abort', stopSpeech, { once: true });
      const playback = createAnswerPlayback(lang, speech, (chunk) => {
        setSpokenChunk(chunk ?? '');
        setPhaseState('speaking');
      });
      let text = '';
      let messageId: string | undefined;
      let answer = emptyAnswer;
      let proposed: Action | undefined;

      const recordMeta = (conversationId: string) => {
        if (conversation.current === null) {
          useCopilotThreadStore.getState().assignNewThread(homeId, conversationId);
        }
        conversation.current = conversationId;
      };
      // Device-only changes apply once the answer is complete. Voice never changes page (D11).
      const applyDeviceCommands = (commands: readonly UiCommand[] = []) => {
        for (const command of commands)
          if (command.kind === 'set_theme' || command.kind === 'set_language')
            applyUiCommand(command, t);
      };
      const invalidateDone = () => {
        if (!conversation.current) return;
        void client.invalidateQueries({ queryKey: copilotKeys.conversations(homeId) });
        void client.invalidateQueries({
          queryKey: copilotKeys.thread(homeId, conversation.current),
        });
      };
      const drainInterrupted = (
        first: Promise<IteratorResult<ChatEvent>>,
        rest: AsyncIterator<ChatEvent>,
      ) => {
        void (async () => {
          try {
            let step = await first;
            while (!step.done) {
              if (signal.aborted) return;
              if (step.value.event === 'meta') recordMeta(step.value.data.conversationId);
              else if (step.value.event === 'done') {
                invalidateDone();
                applyDeviceCommands(step.value.data.reply.ui_commands);
              }
              step = await rest.next();
            }
          } catch {
            // Drain only updates cache on completion; errors/aborts must not surface after interrupt.
          }
        })();
      };

      try {
        const events = await streamChat(question, conversation.current, lang, signal, CAPABILITIES);
        const iterator = events[Symbol.asyncIterator]();
        while (true) {
          const pending = iterator.next();
          const result = await nextOrInterrupt(pending, turnInterrupt.signal);
          if (signal.aborted) return undefined;
          if (result === 'interrupted') {
            drainInterrupted(pending, iterator);
            return undefined;
          }
          if (result.done) {
            applyDeviceCommands(answer.uiCommands);
            break;
          }
          const event = result.value;
          answer = applyEvent(answer, event);
          setMood(event.event === 'done' ? 'happy' : answerState(answer));
          // The card shows as soon as it is known, while Wappi is still talking.
          proposed = answer.actions?.find((action) => action.status === 'proposed') ?? proposed;
          if (proposed) {
            setProposal(proposed);
            if (event.event === 'action_proposal') setCardReady(false);
          }
          switch (event.event) {
            case 'meta':
              recordMeta(event.data.conversationId);
              break;
            case 'token':
              text += event.data.text;
              setLine(text);
              playback.feed(text);
              break;
            case 'done':
              setCardReady(true);
              messageId = event.data.messageId;
              invalidateDone();
              setLine(event.data.reply.text);
              // The saved reply can differ from the tokens. Keep the offsets into the spoken stream.
              if (!text) playback.feed(event.data.reply.text);
              break;
            case 'error':
              throw new VoiceError(event.data.code === 'consent_required' ? 'consent' : 'failed');
          }
        }
        await playback.end();
        // Interrupt stops only the speech: the next turn starts listening. A failed part also aborts `speech`
        // (the queue gives up), but that is not an interrupt: the whole answer still plays, and Interrupt cuts it.
        if (!playback.hasPlayed() && messageId && !signal.aborted && !interrupted.current) {
          const whole = new AbortController();
          speaking.current = whole;
          const stopWhole = () => whole.abort();
          signal.addEventListener('abort', stopWhole, { once: true });
          try {
            await playback.playFull(messageId, whole.signal);
          } finally {
            signal.removeEventListener('abort', stopWhole);
          }
        }
        // Only a card still waiting for its answer is read out; an interrupted answer leaves it to taps.
        return interrupted.current || signal.aborted ? undefined : proposed;
      } finally {
        stopSpeech();
        signal.removeEventListener('abort', stopSpeech);
        speaking.current = null;
        if (turnInterruptRef.current === turnInterrupt) turnInterruptRef.current = null;
      }
    },
    [client, homeId, lang, setPhaseState, t],
  );

  /** Reads the card out and takes one spoken answer (spec D2, D3, D4b); see `confirmByVoice`. */
  const converse = useCallback(
    async (action: Action, signal: AbortSignal) => {
      const ctl = { interrupt: new AbortController(), tapped: new AbortController() };
      confirmCtl.current = ctl;
      try {
        return await confirmByVoice(
          action,
          {
            say: async (key, title, speech) => {
              const repeat = action.preview.repeat;
              const said =
                (key === 'ask' || key === 'tapAsk') && typeof repeat === 'boolean'
                  ? `${title}. ${t(repeat ? 'wappi.action.repeat' : 'wappi.action.once')}`
                  : title;
              const text = t(`wappi.voice.confirm.${key}`, { title: said });
              setLine(text);
              setSpokenChunk(text);
              await playMp3(await speakPart(text, lang, speech), speech);
              setSpokenChunk('');
            },
            hear: async (listenSignal) => {
              // The echo of the sentence just played must not reach the microphone.
              await waitAbortable(ECHO_COOLDOWN_MS, listenSignal);
              if (listenSignal.aborted) return undefined;
              const detector = createSpeechDetector({
                waitMs: REPLY_WINDOW_MS,
                maxTurnMs: REPLY_MAX_MS,
              });
              level.set(0);
              try {
                return await recordAudio(
                  listenSignal,
                  (status, elapsed) => {
                    const sample = detector.sample(status.metering, elapsed);
                    level.set(sample.level);
                    return sample.decision;
                  },
                  undefined,
                  { permissionChecked: true },
                );
              } finally {
                level.set(0);
              }
            },
            transcribe: (audio, reply) => transcribe(audio, lang, reply),
            mask: (text) => redactPersonalData(text, lang),
            classify: (text, reply) => classifyReply(text, action.id, lang, reply),
            run: async (op) => {
              const result = await runActionRef.current(action.id, conversation.current, op);
              setProposal((now) => (now?.id === action.id ? applyResult(now, result) : now));
              return result;
            },
            setPhase: setPhaseState,
          },
          { signal, interrupt: ctl.interrupt.signal, tapped: ctl.tapped.signal },
        );
      } finally {
        if (confirmCtl.current === ctl) confirmCtl.current = null;
      }
    },
    [lang, level, setPhaseState, t],
  );

  const listen = useCallback(() => {
    setIssue(undefined);
    setLine('');
    setSpokenChunk('');
    setWaiting(false);
    level.set(0);
    void voice.run(
      async (signal) => {
        setPhaseState('starting');
        setMood(undefined);
        await ensureRecordingPermission(signal);
        if (signal.aborted) return;

        let emptyTurns = 0;
        let coolDownAfterSpeak = false;
        while (!signal.aborted) {
          setPhaseState('starting');
          setMood(undefined);
          if (coolDownAfterSpeak) {
            coolDownAfterSpeak = false;
            await waitAbortable(ECHO_COOLDOWN_MS, signal);
            if (signal.aborted) return;
          }
          submitNow.current = false;
          level.set(0);
          const detector = createSpeechDetector();
          const audio = await recordAudio(
            signal,
            (status, elapsed) => {
              const sample = detector.sample(status.metering, elapsed);
              level.set(sample.level);
              if (submitNow.current) return 'submit';
              return sample.decision;
            },
            () => setPhaseState('listening'),
            { permissionChecked: true },
          );
          level.set(0);
          if (signal.aborted) return;
          if (!audio) {
            setWaiting(true);
            return;
          }
          setSpokenChunk('');
          setPhaseState('thinking');
          const question = await transcribe(audio, lang, signal);
          if (signal.aborted) return;
          if (!question) {
            emptyTurns += 1;
            if (emptyTurns >= MAX_EMPTY_RETRIES) throw new VoiceError('empty');
            continue;
          }
          emptyTurns = 0;
          if (question.length > 2000) throw new VoiceError('questionTooLong');
          // Like the web, a spoken question goes on with its personal details masked.
          const masked = redactPersonalData(question, lang);
          setLine(masked);
          setMood(answerState({ ...emptyAnswer, phase: 'thinking' }));
          setProposal(undefined);
          setCardFailed(false);
          let next: string | undefined = masked;
          while (next) {
            const card = await speakTurn(next, signal);
            next = undefined;
            if (card && !signal.aborted) {
              const outcome = await converse(card, signal).catch(() => undefined);
              if (outcome?.kind === 'modify' && !signal.aborted) {
                // The new proposal replaces this one, so the old card must not stay confirmable.
                await runActionRef
                  .current(card.id, conversation.current, 'cancel')
                  .catch(() => undefined);
                setProposal(undefined);
                setLine(outcome.text);
                next = outcome.text;
              }
            }
          }
          coolDownAfterSpeak = !interrupted.current;
        }
      },
      (nextIssue) => {
        if (nextIssue === 'consent') requestConsentRef.current();
        else setIssue(nextIssue);
      },
      () => {
        level.set(0);
        setSpokenChunk('');
        setPhaseState('idle');
      },
      () => setWaiting(true),
    );
  }, [converse, lang, level, setPhaseState, speakTurn, voice]);

  const submit = useCallback(() => {
    submitNow.current = true;
  }, []);

  const interrupt = useCallback(() => {
    interrupted.current = true;
    // Interrupt is Cancel only while Wappi listens for the reply (the flow runs the cancel); while she
    // reads the card it only stops the speech.
    confirmCtl.current?.interrupt.abort();
    turnInterruptRef.current?.abort();
    speaking.current?.abort();
  }, []);

  const toggle = useCallback(() => {
    const current = phaseRef.current;
    if (current === 'idle') listen();
    else if (current === 'listening') submit();
    else if (current === 'speaking' || current === 'confirming') interrupt();
    else voice.stop();
  }, [interrupt, listen, submit, voice]);

  /** A tap on the card: it ends the spoken flow and runs the same request. */
  const actOnCard = useCallback(
    async (op: ActionOp) => {
      const action = proposal;
      if (!action) return;
      confirmCtl.current?.tapped.abort();
      setCardBusy(op);
      setCardFailed(false);
      try {
        const result = await runActionRef.current(action.id, conversation.current, op);
        setProposal((now) => (now?.id === action.id ? applyResult(now, result) : now));
      } catch {
        setCardFailed(true);
      } finally {
        setCardBusy(undefined);
      }
    },
    [proposal],
  );

  return {
    proposal,
    cardReady,
    cardBusy,
    cardFailed,
    actOnCard,
    phase,
    line,
    spokenChunk,
    issue,
    waiting,
    mood,
    level,
    listen,
    submit,
    interrupt,
    toggle,
    stop: voice.stop,
  };
}
