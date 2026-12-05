import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';

import { SegmentedControl } from '@/components/segmented-control';
import { Button, ButtonText } from '@/components/ui/button';
import { Input, InputField } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { privacyKeys } from '@/features/privacy/queries';
import type { Privacy } from '@/features/privacy/schemas';
import { MOCK_NOW } from '@/lib/mock';

import { SettingsError } from './settings-controls';
import { SettingsSheet } from './settings-sheet';

// ISO dates compare as strings.
const pastDate = z.iso.date().refine((value) => value <= MOCK_NOW.toISOString().slice(0, 10));

export function EraseHistorySheet({
  onClose,
  onErased,
}: {
  onClose: () => void;
  onErased: () => void;
}) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const [scope, setScope] = useState<'before' | 'all'>('before');
  const [date, setDate] = useState('');
  const [invalid, setInvalid] = useState(false);
  const [confirming, setConfirming] = useState(false);

  function next() {
    if (scope === 'before' && !pastDate.safeParse(date).success) {
      setInvalid(true);
      return;
    }
    setConfirming(true);
  }

  function erase() {
    client.setQueryData<Privacy>(
      privacyKeys.settings(),
      (data) =>
        data && {
          ...data,
          kept: data.kept.map((row) => ({
            ...row,
            oldest:
              scope === 'all' || row.oldest === null ? null : row.oldest < date ? date : row.oldest,
          })),
        },
    );
    onErased();
    onClose();
  }

  return (
    <SettingsSheet title={t('privacy.erase')} onClose={onClose}>
      {confirming ? (
        <>
          <Text>
            {scope === 'all' ? t('privacy.questionAll') : t('privacy.questionBefore', { date })}
          </Text>
          <Text size="sm" className="text-muted-foreground">
            {t('privacy.noUndo')}
          </Text>
          <Button variant="destructive" onPress={erase}>
            <ButtonText>{t('privacy.confirmErase')}</ButtonText>
          </Button>
        </>
      ) : (
        <>
          <SegmentedControl
            value={scope}
            options={[
              { value: 'before', label: t('privacy.before') },
              { value: 'all', label: t('privacy.all') },
            ]}
            onChange={(value) => {
              setScope(value);
              setInvalid(false);
            }}
          />
          {scope === 'before' && (
            <Input isInvalid={invalid}>
              <InputField
                aria-label={t('privacy.date')}
                placeholder={t('privacy.date')}
                maxLength={10}
                value={date}
                onChangeText={(value) => {
                  setDate(value);
                  setInvalid(false);
                }}
              />
            </Input>
          )}
          {invalid && <SettingsError>{t('privacy.dateInvalid')}</SettingsError>}
          <Button onPress={next}>
            <ButtonText>{t('privacy.continue')}</ButtonText>
          </Button>
        </>
      )}
    </SettingsSheet>
  );
}
