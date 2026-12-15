import { FlashList, type ListRenderItem } from '@shopify/flash-list';
import { useCallback } from 'react';
import { View } from 'react-native';
import { KeyboardChatScrollView } from 'react-native-keyboard-controller';

import type { useChat } from '@/features/copilot/chat/use-chat';
import type { AssistantMessage, Message, Rating } from '@/features/copilot/schemas';
import type { Home } from '@/features/household/schemas';
import type { useChatScroll } from '@/screens/wappi/use-chat-scroll';

import { AnswerCard, type AnswerSheet } from './answer-card';
import { ChatBubble } from './chat-bubble';
import { JumpToLatest } from './jump-to-latest';

// Position keys: a local question takes its server ID after the reply, and a new key would lose the scroll anchor.
const messageKey = (message: Message, index: number) => `${message.role}-${index}`;
const messageType = (message: Message) => message.role;

export function ChatList({
  messages,
  replying,
  scroll,
  chat,
  focused,
  openAnswer,
  rate,
  online,
  retry,
  cannotSend,
  followUp,
  ended,
  detail,
  ratingPending,
  reading,
  read,
}: {
  messages: Message[];
  replying: boolean;
  scroll: ReturnType<typeof useChatScroll>;
  chat: ReturnType<typeof useChat>;
  focused: boolean;
  openAnswer: (kind: AnswerSheet, answer: AssistantMessage) => void;
  rate: (id: string, rating: Rating) => void;
  online: boolean;
  retry: () => void;
  cannotSend: boolean;
  followUp: (text: string) => void;
  ended: ReadonlySet<string>;
  detail: Home['detail'];
  ratingPending: boolean;
  reading: string | undefined;
  read: ((id: string, text: string) => void) | undefined;
}) {
  const { ref, listKey, props, onContentSizeChange, onLayout, atEnd, unseen, jumpToLatest } =
    scroll;
  const last = messages.length - 1;
  const renderItem = useCallback<ListRenderItem<Message>>(
    ({ item, index }) => (
      <View className="px-4 pb-4">
        {item.role === 'user' ? (
          <ChatBubble message={item} enter={index >= last - 1 && replying} />
        ) : (
          <AnswerCard
            message={item}
            live={index === last && replying ? chat.live : undefined}
            last={focused && index === last}
            open={openAnswer}
            feedback={rate}
            retry={index === last && chat.failedQuestion && online ? retry : undefined}
            newTurn={chat.acceptedFailedQuestion}
            followUp={index === last && !cannotSend ? followUp : undefined}
            ended={ended}
            detail={detail}
            ratingPending={ratingPending}
            reading={reading === item.id}
            read={item.phase === 'done' && item.text ? read : undefined}
          />
        )}
      </View>
    ),
    [
      last,
      replying,
      chat.live,
      focused,
      openAnswer,
      rate,
      chat.failedQuestion,
      online,
      retry,
      chat.acceptedFailedQuestion,
      cannotSend,
      followUp,
      ended,
      detail,
      reading,
      ratingPending,
      read,
    ],
  );

  return (
    <View className="flex-1" onLayout={(event) => onLayout(event.nativeEvent.layout.height)}>
      <FlashList
        key={listKey}
        ref={ref}
        data={messages}
        extraData={renderItem}
        keyExtractor={messageKey}
        getItemType={messageType}
        renderItem={renderItem}
        renderScrollComponent={KeyboardChatScrollView}
        overrideProps={props}
        onContentSizeChange={onContentSizeChange}
        // An opened chat starts at its last row (startRenderingFromBottom would pad short content and
        // hide the turn height); a list mounted by a first question is placed by the anchor instead.
        initialScrollIndex={messages.length && !replying ? messages.length - 1 : undefined}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
      />
      {!atEnd ? (
        <JumpToLatest
          state={replying ? 'writing' : unseen ? 'new' : 'idle'}
          onPress={jumpToLatest}
        />
      ) : null}
    </View>
  );
}
