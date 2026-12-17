import { useFocusEffect } from 'expo-router';
import { useCallback, useLayoutEffect, useRef } from 'react';
import { AppState } from 'react-native';

import { isRequestingRecordingPermission } from '@/features/copilot/voice/audio';
import { voiceIssue } from '@/features/copilot/voice/voice-errors';

export function useVoiceTask() {
  const focused = useRef(false);
  const active = useRef<AbortController | null>(null);
  const onBg = useRef<(() => void) | undefined>(undefined);
  const stop = useCallback(() => active.current?.abort(), []);

  useLayoutEffect(
    () => () => {
      focused.current = false;
      stop();
    },
    [stop],
  );
  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      const subscription = AppState.addEventListener('change', (state) => {
        const task = active.current;
        if (state === 'background' && task && !isRequestingRecordingPermission(task.signal)) {
          onBg.current?.();
          stop();
        }
      });
      return () => {
        focused.current = false;
        subscription.remove();
        stop();
      };
    }, [stop]),
  );

  const run = useCallback(
    async (
      action: (signal: AbortSignal) => Promise<void>,
      onError: (issue: ReturnType<typeof voiceIssue>) => void,
      onFinish: () => void,
      onBackground?: () => void,
    ) => {
      if (!focused.current) {
        onFinish();
        return;
      }
      stop();
      const task = new AbortController();
      active.current = task;
      onBg.current = onBackground;
      try {
        await action(task.signal);
      } catch (error) {
        if (!task.signal.aborted) onError(voiceIssue(error));
      } finally {
        if (active.current === task) {
          active.current = null;
          onBg.current = undefined;
          onFinish();
        }
      }
    },
    [stop],
  );

  return { run, stop };
}
