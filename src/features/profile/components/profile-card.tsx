import { useTranslation } from 'react-i18next';

import { actionIcons } from '@/components/action-icons';
import { ErrorState } from '@/components/states/error-state';
import { LoadingState } from '@/components/states/loading-state';
import { Button, ButtonIcon, ButtonText } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { useMe } from '@/features/profile/hooks/use-me';

// Profile read from FastAPI with the Keycloak access token (GET /users/me).
export function ProfileCard() {
  const { t } = useTranslation();
  const me = useMe();

  if (me.isPending) return <LoadingState className="flex-none" />;
  if (me.isError) {
    return <ErrorState className="flex-none" error={me.error} onRetry={() => void me.refetch()} />;
  }

  const { email, full_name: name } = me.data;

  return (
    <Card>
      {name && (
        <Heading size="md" accessibilityRole="header">
          {name}
        </Heading>
      )}
      <Text selectable size="sm" className="text-muted-foreground">
        {email}
      </Text>
      <Button variant="outline" isDisabled={me.isFetching} onPress={() => void me.refetch()}>
        <ButtonIcon as={actionIcons.refresh} />
        <ButtonText>{t('profile.refresh')}</ButtonText>
      </Button>
    </Card>
  );
}
