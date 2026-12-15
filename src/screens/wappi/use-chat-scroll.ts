import type { FlashListRef } from '@shopify/flash-list';
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import type { Message } from '@/features/copilot/schemas';

export function useChatScroll(count: number, replying: boolean, tabBarSpace: number) {
  const scroll = useRef<FlashListRef<Message>>(null);
  const [listKey, setListKey] = useState(0);
  // The chat list lifts itself; a screen without it (greeting, consent) shrinks above the raised composer.
  const { height: keyboardHeight } = useReanimatedKeyboardAnimation();
  const listless = count === 0;
  const lifted = useAnimatedStyle(() => ({
    paddingBottom: listless ? Math.max(0, Math.abs(keyboardHeight.get()) - tabBarSpace) : 0,
  }));
  // Anchor a sent question at the top: blank space under it holds the place the reply grows into.
  const blankSpace = useSharedValue(0);
  const viewport = useRef(0);
  const contentHeight = useRef(0);
  // The sent question's row; its laid-out top is read from the list (rows above can shrink on send).
  const anchor = useRef<{ index: number; scrolled: boolean } | null>(null);
  const rowCount = useRef(0);
  useLayoutEffect(() => {
    rowCount.current = count;
  }, [count]);
  const [atEnd, setAtEnd] = useState(true);
  const [unseen, setUnseen] = useState(false);
  const scrollProps = useMemo(
    () => ({
      keyboardLiftBehavior: 'whenAtEnd' as const,
      offset: tabBarSpace,
      blankSpace,
      onEndVisible: (visible: boolean) => {
        setAtEnd(visible);
        if (visible) setUnseen(false);
      },
    }),
    [tabBarSpace, blankSpace],
  );

  // Runs on content and list size changes: the first question mounts the list after the send.
  const fillBelow = useCallback(() => {
    const sent = anchor.current;
    // Until the question's row renders, the list still holds a stale layout at that index.
    if (!sent || sent.index >= rowCount.current) return;
    const top = scroll.current?.getLayout(sent.index)?.y;
    if (top === undefined) return;
    blankSpace.set(Math.max(0, viewport.current - (contentHeight.current - top)));
    if (!sent.scrolled) {
      sent.scrolled = true;
      scroll.current?.scrollToOffset({ offset: top, animated: true });
    }
  }, [blankSpace]);
  const onContentSizeChange = useCallback(
    (_: number, height: number) => {
      contentHeight.current = height;
      fillBelow();
    },
    [fillBelow],
  );

  const wasReplying = useRef(replying);
  useLayoutEffect(() => {
    // A turn can also end below the fold when it is stopped or fails.
    if (wasReplying.current && !replying && !atEnd) setUnseen(true);
    wasReplying.current = replying;
  }, [atEnd, replying]);

  const reset = useCallback(() => {
    anchor.current = null;
    blankSpace.set(0);
    setListKey((key) => key + 1);
  }, [blankSpace]);

  function markSent(index: number) {
    anchor.current = { index, scrolled: false };
    blankSpace.set(viewport.current);
  }

  function onLayout(height: number) {
    viewport.current = height;
    fillBelow();
  }

  function jumpToLatest() {
    setUnseen(false);
    void scroll.current?.scrollToEnd({ animated: true });
  }

  return {
    ref: scroll,
    listKey,
    props: scrollProps,
    onContentSizeChange,
    onLayout,
    atEnd,
    unseen,
    jumpToLatest,
    lifted,
    reset,
    markSent,
  };
}
