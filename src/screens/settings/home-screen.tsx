import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Banner } from '@/components/shared/banner';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { ListGroup, ListRow } from '@/components/shared/list-group';
import { RoundIconButton } from '@/components/shared/round-icon-button';
import { EmptyState } from '@/components/states/empty-state';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { Card } from '@/components/ui/card';
import { EditIcon, Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useAcceptInvite } from '@/features/household/hooks/use-accept-invite';
import { useCurrentAccount } from '@/features/profile/hooks/use-current-account';
import { useHomeErrorText } from '@/features/household/hooks/use-home-error';
import { useLeaveHome } from '@/features/household/hooks/use-household-actions';
import { homeQuery, membersQuery } from '@/features/household/queries';
import type { Member } from '@/features/household/schemas';
import { showSnackbar } from '@/stores/snackbar-store';
import { InviteForm } from '@/features/household/components/invite-form';
import { HomeEditSheet } from '@/features/household/components/home-edit-sheet';
import { weatherKeys } from '@/features/weather/queries';
import { DetailScreen } from '@/components/layout/detail-screen';
import { QueryState } from '@/components/states/query-state';
import { HomeInviteCard } from '@/features/household/components/home-invite-card';
import { MemberActions } from '@/features/household/components/member-actions';

import { HomeMembersSection, MembersSkeleton } from './components/home-members-section';

/** The owner's page: the invite card, then the members. */
function HomeSkeleton() {
  const { t } = useTranslation();
  return (
    <View className="gap-6 pt-2">
      <View className="gap-2">
        <Text size="sm" className="text-muted-foreground px-2 font-semibold">
          {t('home.inviteSection')}
        </Text>
        <Skeleton>
          <Card className="items-center gap-3">
            <Bone className="h-5 w-56" />
            <Bone className="h-10 w-full" />
          </Card>
        </Skeleton>
      </View>
      <View className="gap-2">
        <Text size="sm" className="text-muted-foreground px-2 font-semibold">
          {t('home.membersSection')}
        </Text>
        <MembersSkeleton />
      </View>
    </View>
  );
}

export function HomeSettingsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const { id: myId, email, guest } = useCurrentAccount();
  const homeErrorText = useHomeErrorText();

  const client = useQueryClient();
  const home = useQuery(homeQuery());
  const canListMembers = Boolean(home.data && !home.data.isDemo);
  const members = useQuery({
    ...membersQuery(home.data?.id ?? ''),
    enabled: canListMembers,
  });

  const [editOpen, setEditOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const [inlineError, setInlineError] = useState<string | null>(null);

  const acceptInvite = useAcceptInvite();
  const leaveHome = useLeaveHome();

  if (!home.data) {
    return (
      <DetailScreen onBack={() => router.back()} backLabel={t('home.back')} title={t('home.title')}>
        <View className="flex-1 px-4">
          {home.data === null ? (
            <EmptyState title={t('home.membersEmpty')} />
          ) : (
            <QueryState query={home} skeleton={<HomeSkeleton />} />
          )}
        </View>
      </DetailScreen>
    );
  }

  const currentHome = home.data;
  const isOwner = currentHome.role === 'owner' && !currentHome.isDemo;
  const handlePressLeave = () => {
    setLeaveConfirmOpen(true);
  };

  const handleConfirmLeave = async () => {
    setInlineError(null);
    try {
      await leaveHome.mutateAsync();
      setLeaveConfirmOpen(false);
      showSnackbar(t('home.leave.done'));
      router.replace('/');
    } catch (error) {
      setLeaveConfirmOpen(false);
      setInlineError(homeErrorText(error, 'leave'));
    }
  };

  return (
    <DetailScreen
      onBack={() => router.back()}
      backLabel={t('home.back')}
      title={currentHome.name}
      trailing={
        isOwner ? (
          <RoundIconButton
            accessibilityLabel={t('home.editLabel')}
            onPress={() => setEditOpen(true)}
          >
            <Icon as={EditIcon} size="lg" />
          </RoundIconButton>
        ) : undefined
      }
    >
      <ScrollView
        contentContainerClassName="gap-6 px-4 pt-2"
        contentContainerStyle={{ paddingBottom: Math.max(bottom, 24) }}
        keyboardShouldPersistTaps="handled"
      >
        {inlineError ? <Banner tone="error">{inlineError}</Banner> : null}

        {currentHome.isDemo ? <Banner tone="info">{t('home.demoReadOnly')}</Banner> : null}

        {currentHome.role === 'viewer' && email && !guest ? (
          <Card className="gap-3">
            <InviteForm
              onAccept={acceptInvite.mutateAsync}
              joining={acceptInvite.isPending}
              onJoined={() => router.replace('/')}
            />
          </Card>
        ) : null}

        {isOwner ? <HomeInviteCard homeName={currentHome.name} onError={setInlineError} /> : null}
        {canListMembers ? (
          <HomeMembersSection
            members={members}
            myId={myId}
            isOwner={isOwner}
            onSelect={setSelectedMember}
          />
        ) : null}
        {!currentHome.isDemo && currentHome.role === 'member' ? (
          <ListGroup>
            <ListRow
              tone="danger"
              size="tall"
              title={t('home.leave.title')}
              subtitle={t('home.leave.subtitle')}
              trailing="none"
              onPress={handlePressLeave}
            />
          </ListGroup>
        ) : null}
      </ScrollView>

      {isOwner ? (
        <HomeEditSheet
          open={editOpen}
          home={currentHome}
          onProvinceChanged={() =>
            void client.invalidateQueries({ queryKey: weatherKeys.home(currentHome.id) })
          }
          onClose={() => setEditOpen(false)}
        />
      ) : null}

      <MemberActions
        homeId={currentHome.id}
        selectedMember={selectedMember}
        onClose={() => setSelectedMember(null)}
        onError={setInlineError}
      />
      <ConfirmDialog
        open={leaveConfirmOpen}
        title={t('home.leave.dialogTitle', { name: currentHome.name })}
        body={t('home.leave.dialogBody')}
        confirmLabel={t('home.leave.confirm')}
        cancelLabel={t('home.cancel')}
        tone="danger"
        busy={leaveHome.isPending}
        onConfirm={() => void handleConfirmLeave()}
        onCancel={() => setLeaveConfirmOpen(false)}
      />
    </DetailScreen>
  );
}
