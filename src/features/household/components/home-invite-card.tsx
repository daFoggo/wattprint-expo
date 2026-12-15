import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Share, View } from 'react-native';

import { Button, ButtonIcon, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ShareIcon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { useHomeErrorText } from '@/features/household/hooks/use-home-error';
import { useCreateInvite } from '@/features/household/hooks/use-household-actions';
import { formatVnDayLabel } from '@/lib/format';
import { showSnackbar } from '@/stores/snackbar-store';
import { useLocale } from '@/i18n/use-locale';

export function HomeInviteCard({
  homeName,
  onError,
}: {
  homeName: string;
  onError: (message: string | null) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const homeErrorText = useHomeErrorText();
  const [invite, setInvite] = useState<{ code: string; expiresAt: string } | null>(null);
  const createInvite = useCreateInvite();
  const handleGenerateInvite = async (rotated: boolean) => {
    onError(null);
    try {
      const created = await createInvite.mutateAsync();
      setInvite(created);
      if (rotated) showSnackbar(t('home.inviteRotated'));
    } catch (error) {
      onError(homeErrorText(error));
    }
  };

  const handleShareInvite = async () => {
    if (!invite) return;
    try {
      await Share.share({
        message: t('home.inviteShareMessage', { home: homeName, code: invite.code }),
      });
    } catch {
      showSnackbar(t('home.inviteShareFailed'));
    }
  };
  return (
    <View className="gap-2">
      <Text size="sm" className="text-muted-foreground px-2 font-semibold">
        {t('home.inviteSection')}
      </Text>
      <Card className="items-center gap-3">
        {invite ? (
          <>
            <Text
              selectable
              size="2xl"
              bold
              className="text-foreground text-center tracking-widest tabular-nums"
            >
              {invite.code}
            </Text>
            <Text size="sm" className="text-muted-foreground text-center">
              {t('home.inviteExpiry', {
                date: formatVnDayLabel(invite.expiresAt, locale, {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                }),
              })}
            </Text>
            <Button className="w-full" onPress={() => void handleShareInvite()}>
              <ButtonIcon as={ShareIcon} />
              <ButtonText>{t('home.inviteShare')}</ButtonText>
            </Button>
            <View className="flex-row flex-wrap items-center justify-center gap-1">
              <Text size="sm" className="text-muted-foreground text-center">
                {t('home.inviteHint')}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('home.inviteRotate')}
                disabled={createInvite.isPending}
                onPress={() => void handleGenerateInvite(true)}
                className="min-h-12 justify-center px-2"
              >
                <Text size="sm" className="text-primary-strong font-semibold underline">
                  {t('home.inviteRotate')}
                </Text>
              </Pressable>
            </View>
          </>
        ) : (
          <>
            <Text size="sm" className="text-muted-foreground text-center">
              {t('home.inviteHint')}
            </Text>
            <Button
              className="w-full"
              isDisabled={createInvite.isPending}
              onPress={() => void handleGenerateInvite(false)}
            >
              {createInvite.isPending ? <ButtonSpinner /> : null}
              <ButtonText>{t('home.inviteCreate')}</ButtonText>
            </Button>
          </>
        )}
      </Card>
    </View>
  );
}
