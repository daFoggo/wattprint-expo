import { FlashList, type ListRenderItem } from '@shopify/flash-list';
import { useCallback, useMemo } from 'react';
import { View } from 'react-native';
import { KeyboardChatScrollView } from 'react-native-keyboard-controller';

import type { Message } from '@/features/copilot/schemas';

import { AnswerCard } from './answer-card';
import { ChatBubble } from './chat-bubble';
import { JumpToLatest } from './jump-to-latest';
import { useWappiActions, useWappiState } from './wappi-provider';

// Position keys: a local question takes its server ID after the reply, and a new key would lose the scroll anchor.
const messageKey = (message: Message, index: number) => `${message.role}-${index}`;
const questionBefore = (messages: Message[], index: number) => {
  const before = messages[index - 1];
  return before?.role === 'user' ? before.text : undefined;
};
const messageType = (message: Message) => message.role;

export function ChatList() {
  const {
    messages,
    replying,
    live,
    failedQuestion,
    acceptedFailedQuestion,
    online,
    cannotSend,
    ended,
    ratingPending,
    reading,
    canRead,
    scroll,
  } = useWappiState();
  const { meta, openAnswer, rate, retryLast, followUp, toggleReading, notify } = useWappiActions();
  const { ref, listKey, props, onContentSizeChange, onLayout, atEnd, unseen, jumpToLatest } =
    scroll;
  const last = messages.length - 1;
  const read = canRead ? toggleReading : undefined;

  const extraData = useMemo(
    () => ({
      last,
      replying,
      reading,
      ratingPending,
      cannotSend,
      online,
      failedQuestion,
      ended,
      focused: meta.focused,
      canRead,
    }),
    [
      last,
      replying,
      reading,
      ratingPending,
      cannotSend,
      online,
      failedQuestion,
      ended,
      meta.focused,
      canRead,
    ],
  );

  const renderItem = useCallback<ListRenderItem<Message>>(
    ({ item, index }) => (
      <View className="px-4 pb-4">
        {item.role === 'user' ? (
          <ChatBubble message={item} enter={index >= last - 1 && replying} />
        ) : (
          <AnswerCard
            message={item}
            live={index === last && replying ? live : undefined}
            last={meta.focused && index === last}
            open={openAnswer}
            feedback={rate}
            retry={index === last && failedQuestion && online ? retryLast : undefined}
            newTurn={acceptedFailedQuestion}
            followUp={!cannotSend && index === last ? followUp : undefined}
            ended={ended}
            detail={meta.home.detail}
            ratingPending={ratingPending}
            reading={reading === item.id}
            read={item.phase === 'done' && item.text ? read : undefined}
            notify={notify}
            question={questionBefore(messages, index)}
            ask={cannotSend ? undefined : followUp}
          />
        )}
      </View>
    ),
    [
      last,
      replying,
      live,
      meta.focused,
      meta.home.detail,
      openAnswer,
      rate,
      failedQuestion,
      online,
      retryLast,
      acceptedFailedQuestion,
      cannotSend,
      followUp,
      ended,
      ratingPending,
      reading,
      read,
      notify,
      messages,
    ],
  );

  return (
    <View className="flex-1" onLayout={(event) => onLayout(event.nativeEvent.layout.height)}>
      <FlashList
        key={listKey}
        ref={ref}
        data={messages}
        extraData={extraData}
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
