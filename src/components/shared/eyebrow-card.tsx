import { router, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { RoundIconButton } from '@/components/shared/round-icon-button';
import { Card } from '@/components/ui/card';
import { ChevronRightIcon, Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';

type Props = { eyebrow: string; href?: Href; children?: ReactNode };

export function EyebrowCard({ eyebrow, href, children }: Props) {
  return (
    <Card>
      {/* The row is 48 dp and reaches 8 dp into the card padding, so the 32 dp circle sits on the card edge, centred
          on the title, while the whole 48 dp target stays inside its parent (Android drops touches outside it). */}
      <View className="-my-2 -mr-2 min-h-12 flex-row items-center gap-3">
        <Text
          size="lg"
          accessibilityRole="header"
          className="text-primary-strong flex-1 font-semibold"
        >
          {eyebrow}
        </Text>
        {href ? (
          <RoundIconButton accessibilityLabel={eyebrow} onPress={() => router.push(href)}>
            <View className="bg-muted size-8 items-center justify-center rounded-full">
              <Icon as={ChevronRightIcon} size="md" className="text-muted-foreground" />
            </View>
          </RoundIconButton>
        ) : null}
      </View>
      {children}
    </Card>
  );
}
