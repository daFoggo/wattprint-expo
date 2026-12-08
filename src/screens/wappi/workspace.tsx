import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Keyboard,
  KeyboardAvoidingView,
  ScrollView,
  View,
  type ScrollViewInstance,
} from 'react-native';

import { Headline } from '@/components/headline';
import { RoundIconButton } from '@/components/round-icon-button';
import { ScreenHeader } from '@/components/screen-header';
import { Button, ButtonIcon, ButtonText } from '@/components/ui/button';
import { AddIcon, ArrowUpIcon, ClockIcon, Icon } from '@/components/ui/icon';
import { Input, InputField } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { WappiAvatar } from '@/features/copilot/components/wappi-avatar';
import { useChat } from '@/features/copilot/hooks/use-chat';
import { demoQuestionId } from '@/features/copilot/mock-data';
import { suggestions } from '@/features/copilot/replies';
import type { Conversation, Message } from '@/features/copilot/schemas';
import { useSetConsent } from '@/features/privacy/hooks/use-privacy-actions';
import { consentsQuery } from '@/features/privacy/queries';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';
import { HeaderActions } from '@/screens/app-header/header-actions';

import { AnswerCard, ChatBubble } from './chat-thread';
import { ConversationSheet, WappiSheet } from './conversation-sheet';
import { FeedbackSheet } from './feedback-sheet';
import { useConversationHistory } from './use-conversation-history';

type Sheet =
  | { kind: 'history' }
  | { kind: 'consent'; question: string }
  | { kind: 'feedback' | 'source'; answer: Message };

export function WappiWorkspace({ conversations }: { conversations: Conversation[] }) {
  const { t } = useTranslation();
  const thread = useConversationHistory(conversations);
  const { messages, send, isReplying } = useChat(thread.id);
  const [draft, setDraft] = useState('');
  const [sheet, setSheet] = useState<Sheet>();
  // The real consent (PUT /users/me/consents/wappi), the same one Privacy shows.
  const consents = useQuery(consentsQuery());
  const grant = useSetConsent();
  const wappiGranted = consents.data?.some((c) => c.purpose === 'wappi' && c.granted) ?? false;
  const scroll = useRef<ScrollViewInstance>(null);
  const tabBarInset = useTabBarInset();
  const close = () => setSheet(undefined);

  function show(next: Sheet) {
    Keyboard.dismiss();
    setSheet(next);
  }

  function sendQuestion(value: string) {
    const question = value.trim();
    if (!question || isReplying || consents.isPending) return;
    // Unknown consent is not "not granted": retry the read instead of asking again.
    if (consents.isError) {
      void consents.refetch();
      return;
    }
    if (!wappiGranted) {
      show({ kind: 'consent', question });
      return;
    }
    send(question);
    setDraft('');
  }

  const orderedSuggestions = messages.length
    ? [...suggestions.slice(1), suggestions[0]]
    : suggestions;
  const composer = t('wappi.composer');

  return (
    <KeyboardAvoidingView behavior="padding" className="flex-1">
      <View className="px-4">
        <ScreenHeader
          title={t('tabs.wappi')}
          action={
            <View className="flex-row items-center">
              <RoundIconButton
                accessibilityLabel={t('wappi.new')}
                onPress={() => {
                  thread.newThread();
                  setDraft('');
                }}
              >
                <Icon as={AddIcon} size="lg" />
              </RoundIconButton>
              <RoundIconButton
                accessibilityLabel={t('wappi.history.title')}
                onPress={() => show({ kind: 'history' })}
              >
                <Icon as={ClockIcon} size="lg" />
              </RoundIconButton>
              <HeaderActions />
            </View>
          }
        />
      </View>
      <ScrollView
        key={thread.id}
        ref={scroll}
        className="flex-1"
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => {
          // A frame later: on Android the native view still clamps to the old height here.
          if (messages.length > 2 || isReplying)
            requestAnimationFrame(() => scroll.current?.scrollToEnd({ animated: false }));
        }}
      >
        <View className="gap-2 px-4 pt-2 pb-3">
          <View className="items-center gap-1 pb-2">
            <WappiAvatar state="playful" size={96} />
            <Headline>{t('wappi.greeting')}</Headline>
          </View>
          {messages.map((message) =>
            message.role === 'user' ? (
              <ChatBubble key={message.id} message={message} />
            ) : (
              <AnswerCard
                key={message.id}
                message={message}
                openSource={() => show({ kind: 'source', answer: message })}
                feedback={{
                  up: () =>
                    thread.updateMessage(message.id, (current) => ({
                      ...current,
                      feedback: 'up',
                      feedbackDetails: undefined,
                    })),
                  down: () => show({ kind: 'feedback', answer: message }),
                }}
              />
            ),
          )}
          {isReplying ? (
            <Text size="sm" className="text-muted-foreground" accessibilityLiveRegion="polite">
              {t('wappi.replying')}
            </Text>
          ) : null}
        </View>
      </ScrollView>
      {/* The floating tab bar (Android) sits under the composer, so the dock clears it. */}
      <View className="gap-1 pb-2" style={{ marginBottom: tabBarInset }}>
        <ScrollView
          horizontal
          keyboardShouldPersistTaps="handled"
          showsHorizontalScrollIndicator={false}
          className="grow-0"
        >
          <View className="flex-row gap-2 px-4">
            {orderedSuggestions.map(({ kind }) => {
              const label = t(`wappi.suggest.${kind}`);
              return (
                <Button
                  key={kind}
                  size="sm"
                  variant="outline"
                  isDisabled={isReplying}
                  onPress={() => sendQuestion(label)}
                >
                  <ButtonText>{label}</ButtonText>
                </Button>
              );
            })}
          </View>
        </ScrollView>
        <View className="flex-row items-center gap-2 px-4">
          <View className="flex-1">
            <Input>
              <InputField
                aria-label={composer}
                placeholder={composer}
                value={draft}
                onChangeText={setDraft}
                returnKeyType="send"
                onSubmitEditing={() => sendQuestion(draft)}
              />
            </Input>
          </View>
          <Button
            size="icon"
            accessibilityLabel={t('wappi.send')}
            isDisabled={!draft.trim() || isReplying}
            onPress={() => sendQuestion(draft)}
          >
            <ButtonIcon as={ArrowUpIcon} />
          </Button>
        </View>
      </View>

      {sheet?.kind === 'history' ? (
        <ConversationSheet
          conversations={conversations}
          close={close}
          open={(id) => {
            thread.open(id);
            setDraft('');
            close();
          }}
          edit={thread.edit}
          undo={thread.undo}
        />
      ) : null}
      {sheet?.kind === 'consent' ? (
        <WappiSheet title={t('wappi.consent.title')} close={close}>
          <Text>{t('wappi.consent.data')}</Text>
          <Text>{t('wappi.consent.recipient')}</Text>
          <View className="flex-row justify-end gap-2">
            <Button variant="outline" onPress={close}>
              <ButtonText>{t('wappi.consent.decline')}</ButtonText>
            </Button>
            <Button
              isDisabled={grant.isPending}
              onPress={() =>
                grant.mutate(
                  { purpose: 'wappi', granted: true },
                  {
                    onSuccess: () => {
                      send(sheet.question);
                      setDraft('');
                      close();
                    },
                  },
                )
              }
            >
              <ButtonText>{t('wappi.consent.accept')}</ButtonText>
            </Button>
          </View>
        </WappiSheet>
      ) : null}
      {sheet?.kind === 'feedback' ? (
        <FeedbackSheet
          initial={sheet.answer.feedbackDetails}
          close={close}
          submit={(feedbackDetails) => {
            thread.updateMessage(sheet.answer.id, (current) => ({
              ...current,
              feedback: 'down',
              feedbackDetails,
            }));
            close();
          }}
        />
      ) : null}
      {sheet?.kind === 'source' ? (
        <SourceSheet messages={messages} answer={sheet.answer} close={close} />
      ) : null}
    </KeyboardAvoidingView>
  );
}

function SourceSheet({
  messages,
  answer,
  close,
}: {
  messages: Message[];
  answer: Message;
  close: () => void;
}) {
  const { t } = useTranslation();
  const question = messages[messages.findIndex(({ id }) => id === answer.id) - 1];
  return (
    <WappiSheet title={t('wappi.source.title')} close={close}>
      <Text bold>{t('wappi.source.query')}</Text>
      {question ? (
        <Text selectable>{question.id === demoQuestionId ? t(question.text) : question.text}</Text>
      ) : null}
      <Text bold>{t('wappi.source.records')}</Text>
      {answer.widgets.length ? (
        answer.widgets.map(({ kind }) => <Text key={kind}>{t(`wappi.reply.${kind}`)}</Text>)
      ) : (
        <Text>{t('wappi.source.none')}</Text>
      )}
      <Text>{t('wappi.source.local')}</Text>
    </WappiSheet>
  );
}
