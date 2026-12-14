import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useDeferredValue, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, Share, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/shared/avatar';
import { Banner } from '@/components/shared/banner';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { DetailHeader } from '@/components/layout/detail-header';
import { ListGroup, ListRow } from '@/components/shared/list-group';
import { RadioRow } from '@/components/shared/radio-row';
import { RoundIconButton } from '@/components/shared/round-icon-button';
import { SheetHeader } from '@/components/shared/sheet-header';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { OfflineState } from '@/components/states/offline-state';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
} from '@/components/ui/actionsheet';
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Divider } from '@/components/ui/divider';
import { EditIcon, Icon, ShareIcon, TrashIcon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Input, InputField } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { isGuestEmail } from '@/features/auth/guest';
import { useAcceptInvite } from '@/features/household/hooks/use-accept-invite';
import { useMe } from '@/features/profile/hooks/use-me';
import { useHomeErrorText } from '@/features/household/hooks/use-home-error';
import {
  useCreateInvite,
  useLeaveHome,
  useRemoveMember,
  useSetMemberDetail,
} from '@/features/household/hooks/use-household-actions';
import { filterMembers, SEARCH_MEMBERS_FROM } from '@/features/household/members';
import { homeQuery, membersQuery } from '@/features/household/queries';
import type { Member } from '@/features/household/schemas';
import { errorCode } from '@/lib/errors';
import { formatVnDayLabel } from '@/lib/format';
import { initialsOf } from '@/lib/initials';
import { useAuthStore } from '@/stores/auth-store';
import { showSnackbar } from '@/stores/snackbar-store';

import { InviteForm } from '@/features/household/components/invite-form';

import { HomeEditSheet } from '@/screens/settings/components/home-edit-sheet';

function MembersSkeleton() {
  return (
    <Skeleton>
      <ListGroup>
        {[0, 1, 2].map((row) => (
          <View key={row} className="min-h-14 flex-row items-center gap-3 px-4 py-2">
            <Bone className="size-10" />
            <View className="flex-1 gap-1">
              <Bone className="h-6 w-32" />
              <Bone className="h-5 w-44" />
            </View>
            <Bone className="h-6 w-16" />
          </View>
        ))}
      </ListGroup>
    </Skeleton>
  );
}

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
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const authUser = useAuthStore((s) => s.user);
  const me = useMe();
  const myId = me.data?.id ?? authUser?.id;
  const email = me.data?.email ?? authUser?.email;
  const homeErrorText = useHomeErrorText();

  const home = useQuery(homeQuery());
  const canListMembers = Boolean(home.data && !home.data.isDemo);
  const members = useQuery({
    ...membersQuery(home.data?.id ?? ''),
    enabled: canListMembers,
  });

  const [editOpen, setEditOpen] = useState(false);
  const [invite, setInvite] = useState<{ code: string; expires_at: string } | null>(null);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [downgradeTarget, setDowngradeTarget] = useState<Member | null>(null);
  const [removeTarget, setRemoveTarget] = useState<Member | null>(null);
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const [inlineError, setInlineError] = useState<string | null>(null);

  const createInvite = useCreateInvite();
  const acceptInvite = useAcceptInvite();
  const setMemberDetail = useSetMemberDetail(home.data?.id ?? '');
  const removeMember = useRemoveMember(home.data?.id ?? '');
  const leaveHome = useLeaveHome();

  if (home.data === undefined) {
    return (
      <View className="bg-background flex-1 px-4">
        <DetailHeader
          onBack={() => router.back()}
          backLabel={t('home.back')}
          title={t('home.title')}
        />
        {home.isError ? (
          <ErrorState error={home.error} onRetry={() => void home.refetch()} />
        ) : home.fetchStatus === 'paused' ? (
          <OfflineState />
        ) : (
          <HomeSkeleton />
        )}
      </View>
    );
  }

  if (home.data === null) {
    return (
      <View className="bg-background flex-1 px-4">
        <DetailHeader
          onBack={() => router.back()}
          backLabel={t('home.back')}
          title={t('home.title')}
        />
        <EmptyState title={t('home.membersEmpty')} />
      </View>
    );
  }

  const currentHome = home.data;
  const isOwner = currentHome.role === 'owner' && !currentHome.isDemo;
  const memberList = members.data ?? [];
  const searchable = memberList.length >= SEARCH_MEMBERS_FROM;
  const shownMembers = searchable ? filterMembers(memberList, deferredSearch) : memberList;

  const roleLabel = (member: Member) => {
    if (member.role === 'owner') return t('home.role.owner');
    return member.detail === 'hourly' ? t('home.role.hourly') : t('home.role.daily');
  };

  const handleGenerateInvite = async (rotated: boolean) => {
    setInlineError(null);
    try {
      const created = await createInvite.mutateAsync();
      setInvite(created);
      if (rotated) showSnackbar(t('home.inviteRotated'));
    } catch (error) {
      setInlineError(homeErrorText(error));
    }
  };

  const handleShareInvite = async () => {
    if (!invite) return;
    try {
      await Share.share({
        message: t('home.inviteShareMessage', { home: currentHome.name, code: invite.code }),
      });
    } catch {
      showSnackbar(t('home.inviteShareFailed'));
    }
  };

  const handleChangeDetail = async (member: Member, detail: 'hourly' | 'daily') => {
    if (member.detail === detail) {
      setSelectedMember(null);
      return;
    }
    setInlineError(null);
    try {
      await setMemberDetail.mutateAsync({ userId: member.id, detail });
      setSelectedMember(null);
      setDowngradeTarget(null);
      showSnackbar(t('home.memberSheet.updated'));
    } catch (error) {
      setSelectedMember(null);
      setDowngradeTarget(null);
      setInlineError(homeErrorText(error));
    }
  };

  const handleConfirmRemove = async () => {
    if (!removeTarget) return;
    setInlineError(null);
    try {
      await removeMember.mutateAsync(removeTarget.id);
      setRemoveTarget(null);
      showSnackbar(t('home.memberSheet.removed'));
    } catch (error) {
      setRemoveTarget(null);
      setInlineError(homeErrorText(error));
    }
  };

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
      if (errorCode(error) === 'home_read_only') {
        setInlineError(t('home.leave.failed'));
      } else {
        setInlineError(homeErrorText(error));
      }
    }
  };

  return (
    <View className="bg-background flex-1">
      <View className="px-4">
        <DetailHeader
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
        />
      </View>

      <ScrollView
        contentContainerClassName="gap-6 px-4 pt-2"
        contentContainerStyle={{ paddingBottom: Math.max(bottom, 24) }}
        keyboardShouldPersistTaps="handled"
      >
        {inlineError ? <Banner tone="error">{inlineError}</Banner> : null}

        {currentHome.isDemo ? <Banner tone="info">{t('home.demoReadOnly')}</Banner> : null}

        {currentHome.role === 'viewer' && email && !isGuestEmail(email) ? (
          <Card className="gap-3">
            <InviteForm acceptInvite={acceptInvite} onJoined={() => router.replace('/')} />
          </Card>
        ) : null}

        {isOwner ? (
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
                      date: formatVnDayLabel(invite.expires_at, locale, {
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
        ) : null}

        {canListMembers ? (
          <View className="gap-2">
            <Text size="sm" className="text-muted-foreground px-2 font-semibold">
              {t('home.membersSection')}
            </Text>
            {members.isError && members.data === undefined ? (
              <ErrorState
                className="flex-none"
                error={members.error}
                onRetry={() => void members.refetch()}
              />
            ) : members.data === undefined && members.fetchStatus === 'paused' ? (
              <OfflineState className="flex-none" />
            ) : members.data === undefined ? (
              <MembersSkeleton />
            ) : (
              <>
                {members.isError ? (
                  <ErrorState
                    className="flex-none"
                    error={members.error}
                    onRetry={() => void members.refetch()}
                  />
                ) : null}
                {searchable ? (
                  <Input>
                    <InputField
                      value={search}
                      onChangeText={setSearch}
                      placeholder={t('home.membersSearch')}
                      aria-label={t('home.membersSearch')}
                      accessibilityLabel={t('home.membersSearch')}
                      returnKeyType="search"
                    />
                  </Input>
                ) : null}
                {memberList.length === 0 ? (
                  <EmptyState className="flex-none" title={t('home.membersEmpty')} />
                ) : shownMembers.length === 0 ? (
                  <EmptyState className="flex-none" title={t('home.membersSearchEmpty')} />
                ) : (
                  <ListGroup>
                    {shownMembers.map((member) => {
                      const isMe = myId === member.id;
                      const displayName = member.name || t('home.unnamed');
                      const canManage = isOwner && !isMe && member.role !== 'owner';
                      return (
                        <ListRow
                          key={member.id}
                          leading={
                            <Avatar
                              initials={initialsOf(displayName)}
                              tone={isMe ? 'me' : 'default'}
                            />
                          }
                          title={displayName}
                          subtitle={
                            [
                              isMe ? t('home.you') : null,
                              member.email !== displayName ? member.email : null,
                            ]
                              .filter(Boolean)
                              .join(' · ') || undefined
                          }
                          value={roleLabel(member)}
                          onPress={canManage ? () => setSelectedMember(member) : undefined}
                          trailing={canManage ? 'chevron' : 'none'}
                        />
                      );
                    })}
                  </ListGroup>
                )}
              </>
            )}
          </View>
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
        <HomeEditSheet open={editOpen} home={currentHome} onClose={() => setEditOpen(false)} />
      ) : null}

      <Actionsheet isOpen={selectedMember !== null} onClose={() => setSelectedMember(null)}>
        <ActionsheetBackdrop />
        <ActionsheetContent>
          <ActionsheetDragIndicatorWrapper>
            <ActionsheetDragIndicator />
          </ActionsheetDragIndicatorWrapper>
          {selectedMember ? (
            <>
              <SheetHeader
                title={t('home.memberSheet.title', {
                  name: selectedMember.name || t('home.unnamed'),
                })}
                onClose={() => setSelectedMember(null)}
                closeLabel={t('home.close')}
              />
              <View className="w-full pb-6">
                <RadioRow
                  title={t('home.memberSheet.hourly')}
                  subtitle={t('home.memberSheet.hourlyDesc')}
                  selected={selectedMember.detail === 'hourly'}
                  onPress={() => void handleChangeDetail(selectedMember, 'hourly')}
                />
                <Divider />
                <RadioRow
                  title={t('home.memberSheet.daily')}
                  subtitle={t('home.memberSheet.dailyDesc')}
                  selected={selectedMember.detail === 'daily'}
                  onPress={() => {
                    if (selectedMember.detail === 'hourly') setDowngradeTarget(selectedMember);
                    setSelectedMember(null);
                  }}
                />
                <Divider />
                <ListRow
                  icon={TrashIcon}
                  tone="danger"
                  title={t('home.memberSheet.remove')}
                  trailing="none"
                  onPress={() => {
                    const target = selectedMember;
                    setSelectedMember(null);
                    setRemoveTarget(target);
                  }}
                />
              </View>
            </>
          ) : null}
        </ActionsheetContent>
      </Actionsheet>

      <ConfirmDialog
        open={downgradeTarget !== null}
        title={t('home.downgradeDialog.title')}
        body={t('home.downgradeDialog.body')}
        confirmLabel={t('home.downgradeDialog.confirm')}
        cancelLabel={t('home.cancel')}
        tone="danger"
        busy={setMemberDetail.isPending}
        onConfirm={() => {
          if (downgradeTarget) void handleChangeDetail(downgradeTarget, 'daily');
        }}
        onCancel={() => setDowngradeTarget(null)}
      />

      <ConfirmDialog
        open={removeTarget !== null}
        title={t('home.removeDialog.title', { name: removeTarget?.name || t('home.unnamed') })}
        body={t('home.removeDialog.body')}
        confirmLabel={t('home.removeDialog.confirm')}
        cancelLabel={t('home.cancel')}
        tone="danger"
        busy={removeMember.isPending}
        onConfirm={() => void handleConfirmRemove()}
        onCancel={() => setRemoveTarget(null)}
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
    </View>
  );
}

export default HomeSettingsScreen;
