import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { hasWappiConsent } from '@/features/privacy/consent';
import { Banner } from '@/components/shared/banner';
import { ErrorState } from '@/components/states/error-state';
import { consentsQuery } from '@/features/privacy/queries';
import { useOnline } from '@/hooks/use-online';
import { VoiceMode } from '@/screens/wappi/components/voice-mode';
import { ConsentSheet } from '@/features/privacy/components/consent-sheet';
import { useLocale } from '@/i18n/use-locale';
import { useVoiceSession } from '@/features/copilot/voice/use-voice-session';

export function VoiceConversation({
  homeId,
  initialId,
  back,
}: {
  homeId: string;
  initialId?: string;
  back: () => void;
}) {
  const { t } = useTranslation();
  const lang = useLocale();
  const online = useOnline();
  const consents = useQuery(consentsQuery());
  const [showConsent, setShowConsent] = useState(false);
  const { phase, line, issue, waiting, mood, listen, submit, interrupt, stop } = useVoiceSession(
    homeId,
    initialId,
    lang,
    () => setShowConsent(true),
  );

  function start() {
    if (hasWappiConsent(consents.data)) listen();
    else setShowConsent(true);
  }

  return (
    <>
      {!online ? <Banner tone="info">{t('wappi.offline')}</Banner> : null}
      {consents.isError && !consents.data ? (
        <ErrorState error={consents.error} onRetry={() => void consents.refetch()} />
      ) : (
        <VoiceMode
          phase={phase}
          line={line}
          issue={issue}
          waiting={waiting}
          ready={online && !consents.isPending}
          mood={mood}
          start={start}
          submit={submit}
          interrupt={interrupt}
          end={() => {
            stop();
            back();
          }}
        />
      )}
      {showConsent ? (
        <ConsentSheet online={online} close={() => setShowConsent(false)} accept={listen} />
      ) : null}
    </>
  );
}
