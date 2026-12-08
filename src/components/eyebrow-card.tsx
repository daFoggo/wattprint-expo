import { router, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { RoundIconButton } from '@/components/round-icon-button';
import { Card } from '@/components/ui/card';
import { ChevronRightIcon, Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';

type Props = { eyebrow: string; href?: Href; children?: ReactNode };

export function EyebrowCard({ eyebrow, href, children }: Props) {
  return (
    <Card>
      <View className="flex-row items-center">
        <Text size="xs" bold className="flex-1 uppercase tracking-wider text-primary-strong">
          {eyebrow}
        </Text>
        {href ? (
          <RoundIconButton accessibilityLabel={eyebrow} onPress={() => router.push(href)}>
            <View className="bg-muted size-7 items-center justify-center rounded-full">
              <Icon as={ChevronRightIcon} size="md" className="text-muted-foreground" />
            </View>
          </RoundIconButton>
        ) : null}
      </View>
      {children}
    </Card>
  );
}
