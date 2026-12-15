import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import type { UseQueryResult } from '@tanstack/react-query';

import { ListGroup } from '@/components/shared/list-group';
import { RadioRow } from '@/components/shared/radio-row';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { SwitchRow } from '@/components/shared/switch-row';
import { Text } from '@/components/ui/text';
import { useSetAiDetail, useSetConsent } from '@/features/privacy/hooks/use-privacy-actions';
import { privacyErrorKey } from '@/features/privacy/privacy-error';
import { type AiDetail, type Consent } from '@/features/privacy/schemas';
import { ConsentSheet } from '@/features/privacy/components/consent-sheet';
import { showSnackbar } from '@/stores/snackbar-store';
import { QueryState } from '@/components/states/query-state';
import type { Home } from '@/features/household/schemas';

const wappiDetails = ['daily', 'hourly'] as const;
/** The Wappi permission switch. */
function PermissionSkeleton() {
  const { t } = useTranslation();
  return (
    <ListGroup>
      <View className="min-h-16 flex-row items-center gap-3 px-4 py-2">
        <Text size="md" className="text-foreground flex-1 font-semibold">
          {t('privacy.wappi.permission')}
        </Text>
        <Skeleton>
          <Bone className="h-7 w-12" />
        </Skeleton>
      </View>
    </ListGroup>
  );
}

/** The detail level radios. */
function DetailLevelsSkeleton() {
  const { t } = useTranslation();
  return (
    <Skeleton>
      <ListGroup>
        {wappiDetails.map((level) => (
          <View key={level} className="min-h-16 flex-row items-center gap-3 px-4 py-2">
            <View className="min-w-0 flex-1 gap-1">
              <Text size="md" className="text-foreground font-semibold">
                {t(`privacy.wappi.${level}.title`)}
              </Text>
              <Text size="sm" className="text-muted-foreground">
                {t(`privacy.wappi.${level}.subtitle`)}
              </Text>
            </View>
            <Bone className="size-6" />
          </View>
        ))}
      </ListGroup>
    </Skeleton>
  );
}

export function WappiPrivacySection({
  home,
  consents,
  aiHome,
  online,
}: {
  home: UseQueryResult<Home | null>;
  consents: UseQueryResult<Consent[]>;
  aiHome: UseQueryResult<{ ai_detail_effective: AiDetail } | null>;
  online: boolean;
}) {
  const { t } = useTranslation();
  const setConsent = useSetConsent();
  const setAiDetail = useSetAiDetail();
  const [consentOpen, setConsentOpen] = useState(false);
  const wappiGranted = consents.data?.some((c) => c.purpose === 'wappi' && c.granted) ?? false;
  const aiDetail = aiHome.data?.ai_detail_effective;
  const isOwner = home.data?.role === 'owner' && !home.data.isDemo;
  const wappiBusy = !online || consentOpen || setConsent.isPending || setAiDetail.isPending;

  const showMappedError = (error: unknown) => {
    showSnackbar(t(privacyErrorKey(error)));
  };

  const handleSelectWappi = async (next: AiDetail) => {
    if (!isOwner || wappiBusy || next === aiDetail) return;
    try {
      await setAiDetail.mutateAsync(next);
      showSnackbar(t('privacy.wappi.saved'));
    } catch (error) {
      showMappedError(error);
    }
  };

  const handleToggleWappi = (granted: boolean) => {
    if (wappiBusy) return;
    if (granted) {
      setConsentOpen(true);
    } else {
      setConsent.mutate(
        { purpose: 'wappi', granted: false },
        {
          onSuccess: () => showSnackbar(t('privacy.wappi.saved')),
          onError: showMappedError,
        },
      );
    }
  };
  return (
    <>
      <View className="gap-2">
        <Text size="sm" className="text-muted-foreground px-2 font-semibold">
          {t('privacy.wappiSection')}
        </Text>
        {consents.data === undefined ? (
          <QueryState className="flex-none" query={consents} skeleton={<PermissionSkeleton />} />
        ) : (
          <ListGroup>
            <SwitchRow
              title={t('privacy.wappi.permission')}
              value={wappiGranted}
              disabled={wappiBusy || (!wappiGranted && aiHome.data === undefined)}
              onValueChange={handleToggleWappi}
            />
          </ListGroup>
        )}
        {aiHome.data === undefined ? (
          <QueryState className="flex-none" query={aiHome} skeleton={<DetailLevelsSkeleton />} />
        ) : aiDetail ? (
          <>
            {home.data === undefined ? (
              <QueryState className="flex-none" query={home} skeleton={null} />
            ) : null}
            <ListGroup>
              {wappiDetails.map((level) => (
                <RadioRow
                  key={level}
                  title={t(`privacy.wappi.${level}.title`)}
                  subtitle={t(`privacy.wappi.${level}.subtitle`)}
                  selected={aiDetail === level}
                  disabled={!isOwner || wappiBusy}
                  onPress={() => void handleSelectWappi(level)}
                />
              ))}
            </ListGroup>
            {home.data !== undefined && !isOwner ? (
              <Text size="xs" className="text-muted-foreground px-2">
                {t('privacy.wappi.ownerOnly')}
              </Text>
            ) : null}
          </>
        ) : null}
      </View>
      {consentOpen ? (
        <ConsentSheet
          online={online}
          close={() => setConsentOpen(false)}
          accept={() => showSnackbar(t('privacy.wappi.saved'))}
        />
      ) : null}
    </>
  );
}
