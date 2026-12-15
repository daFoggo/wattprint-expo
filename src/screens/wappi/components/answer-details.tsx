import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, View } from 'react-native';

import { outboundLabelKey } from '@/features/copilot/chat/text';
import { Banner } from '@/components/shared/banner';
import { Button, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import type { AssistantMessage } from '@/features/copilot/schemas';
import { widgetHref } from '@/screens/wappi/widget-href';

import { type AnswerSheet } from './answer-card';
import { WappiSheet } from './wappi-sheet';

export function AnswerDetails({
  kind,
  answer,
  close,
}: {
  kind: Exclude<AnswerSheet, 'feedback'>;
  answer: AssistantMessage;
  close: () => void;
}) {
  const { t, i18n } = useTranslation();
  const [failed, setFailed] = useState(false);
  const { reply } = answer;
  const title = {
    source: 'wappi.source.title',
    steps: 'wappi.steps.title',
    sql: 'wappi.sql',
    sent: 'wappi.sent.title',
  }[kind];
  const ids = (group: 'parties' | 'kinds', values: string[]) =>
    values
      .map((id) => {
        const key = outboundLabelKey(group, id);
        return i18n.exists(key)
          ? t(key)
          : group === 'parties'
            ? t('wappi.sent.parties.former')
            : id;
      })
      .join(', ');

  return (
    <WappiSheet title={t(title)} close={close}>
      {kind === 'steps'
        ? answer.steps.map((step, index) => (
            <View key={index}>
              <Text bold>{step.label}</Text>
              <Text selectable>{step.detail}</Text>
            </View>
          ))
        : null}
      {kind === 'source'
        ? reply?.sources.map(({ title, url }, index) => {
            const internal = widgetHref(url);
            const external = /^https?:\/\//i.test(url);
            return internal || external ? (
              <Button
                key={index}
                size="sm"
                variant="outline"
                onPress={() => {
                  if (internal) {
                    close();
                    router.push(internal);
                  } else void Linking.openURL(url).catch(() => setFailed(true));
                }}
              >
                <ButtonText>
                  {index + 1}. {title}
                </ButtonText>
              </Button>
            ) : (
              <Text key={index} selectable>
                {index + 1}. {title}
              </Text>
            );
          })
        : null}
      {failed ? <Banner tone="error">{t('wappi.errors.link')}</Banner> : null}
      {kind === 'sql' ? <Text selectable>{reply?.sql}</Text> : null}
      {kind === 'sent' && reply?.sent ? (
        <>
          {reply.sent.parties.length ? (
            <>
              <Text bold>{t('wappi.sent.to')}</Text>
              <Text>{ids('parties', reply.sent.parties)}</Text>
            </>
          ) : null}
          {reply.sent.data.length ? (
            <>
              <Text bold>{t('wappi.sent.data')}</Text>
              <Text>{ids('kinds', reply.sent.data)}</Text>
            </>
          ) : null}
          {reply.sent.detail ? (
            <>
              <Text bold>{t('wappi.sent.detail')}</Text>
              <Text>{t(`wappi.sent.levels.${reply.sent.detail}`)}</Text>
            </>
          ) : null}
        </>
      ) : null}
    </WappiSheet>
  );
}
