import { useDeferredValue, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import type { QueryView } from '@/components/states/query-state';
import { Avatar } from '@/components/shared/avatar';
import { ActionRow, InfoRow, ListGroup } from '@/components/shared/list-group';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { Input, InputField } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import type { Member } from '@/features/household/schemas';
import { initialsOf } from '@/lib/initials';
import { QueryState } from '@/components/states/query-state';

import { filterMembers, SEARCH_MEMBERS_FROM } from './member-search';

export function MembersSkeleton() {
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
export function HomeMembersSection({
  members,
  myId,
  isOwner,
  onSelect,
}: {
  members: QueryView<Member[]>;
  myId: string | undefined;
  isOwner: boolean;
  onSelect: (member: Member) => void;
}) {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const memberList = members.data ?? [];
  const searchable = memberList.length >= SEARCH_MEMBERS_FROM;
  const shownMembers = searchable ? filterMembers(memberList, deferredSearch) : memberList;

  const roleLabel = (member: Member) => {
    if (member.role === 'owner') return t('home.role.owner');
    return member.detail === 'hourly' ? t('home.role.hourly') : t('home.role.daily');
  };
  return (
    <View className="gap-2">
      <Text size="sm" className="text-muted-foreground px-2 font-semibold">
        {t('home.membersSection')}
      </Text>
      {members.data === undefined ? (
        <QueryState className="flex-none" query={members} skeleton={<MembersSkeleton />} />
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
                const subtitle =
                  [isMe ? t('home.you') : null, member.email !== displayName ? member.email : null]
                    .filter(Boolean)
                    .join(' · ') || undefined;
                const leading = (
                  <Avatar initials={initialsOf(displayName)} tone={isMe ? 'me' : 'default'} />
                );
                return canManage ? (
                  <ActionRow
                    key={member.id}
                    leading={leading}
                    title={displayName}
                    subtitle={subtitle}
                    value={roleLabel(member)}
                    onPress={() => onSelect(member)}
                    trailing="chevron"
                  />
                ) : (
                  <InfoRow
                    key={member.id}
                    leading={leading}
                    title={displayName}
                    subtitle={subtitle}
                    value={roleLabel(member)}
                  />
                );
              })}
            </ListGroup>
          )}
        </>
      )}
    </View>
  );
}
