import { useQuery } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Banner } from '@/components/shared/banner';
import { ErrorState } from '@/components/states/error-state';
import { useVoiceSession } from '@/features/copilot/voice/use-voice-session';
import { ConsentSheet } from '@/features/privacy/components/consent-sheet';
import { hasWappiConsent } from '@/features/privacy/consent';
import { consentsQuery } from '@/features/privacy/queries';
import { useOnline } from '@/hooks/use-online';
import { useLocale } from '@/i18n/use-locale';
import { VoiceMode } from '@/screens/wappi/components/voice-mode';
import { useActionRunner } from '@/screens/wappi/use-action-mutations';

import { VoiceActionCard } from './voice-action-card';

export function VoiceConversation({ homeId, initialId }: { homeId: string; initialId?: string }) {
  const { t } = useTranslation();
  const lang = useLocale();
  const online = useOnline();
  const consents = useQuery(consentsQuery());
  const [showConsent, setShowConsent] = useState(false);
  const autoStarted = useRef(false);
  const { run } = useActionRunner(homeId);
  const {
    phase,
    line,
    spokenChunk,
    issue,
    waiting,
    mood,
    level,
    listen,
    toggle,
    stop,
    proposal,
    cardReady,
    cardBusy,
    cardFailed,
    actOnCard,
  } = useVoiceSession(homeId, initialId, lang, () => setShowConsent(true), run);

  const consented = hasWappiConsent(consents.data);

  const startSession = useCallback(() => {
    autoStarted.current = true;
    listen();
  }, [listen]);

  useFocusEffect(
    useCallback(() => {
      if (autoStarted.current || (online && consents.isPending)) return;
      autoStarted.current = true;
      if (online && consented) listen();
    }, [consented, consents.isPending, listen, online]),
  );

  const handleToggle = useCallback(() => {
    if (phase === 'idle') {
      if (hasWappiConsent(consents.data)) startSession();
      else setShowConsent(true);
      return;
    }
    toggle();
  }, [consents.data, phase, startSession, toggle]);

  return (
    <>
      {!online ? <Banner tone="info">{t('wappi.offline')}</Banner> : null}
      {consents.isError && !consents.data ? (
        <ErrorState error={consents.error} onRetry={() => void consents.refetch()} />
      ) : (
        <VoiceMode
          phase={phase}
          line={line}
          spokenChunk={spokenChunk}
          issue={issue}
          waiting={waiting}
          ready={online && !consents.isPending}
          mood={mood}
          level={level}
          toggle={handleToggle}
          endSession={stop}
          card={
            proposal ? (
              <VoiceActionCard
                action={proposal}
                busy={cardBusy}
                failed={cardFailed}
                ready={cardReady}
                act={(op) => void actOnCard(op)}
              />
            ) : undefined
          }
        />
      )}
      {showConsent ? (
        <ConsentSheet online={online} close={() => setShowConsent(false)} accept={startSession} />
      ) : null}
    </>
  );
}
