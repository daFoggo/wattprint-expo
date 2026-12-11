import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { Badge, BadgeText } from '@/components/ui/badge';

type PreviewStateProps = {
  title: string;
  description?: string;
  // Replaces the default "when there is enough data" line, for a preview that waits on the user, not on data.
  hint?: string;
  // The real screen part rendered with sample data, so the user sees what the feature will show.
  children: ReactNode;
};

/**
 * A "not enough data yet" state that shows the feature instead of only saying so: the reason on top, then the
 * real component with sample data, dimmed, marked "Ví dụ" and read by screen readers as one sample label.
 */
export function PreviewState({ title, description, hint, children }: PreviewStateProps) {
  const { t } = useTranslation();
  return (
    <View className="gap-4">
      <View className="gap-1 px-2 pt-2">
        <Text
          accessibilityRole="header"
          className="font-sans text-foreground text-lg font-semibold"
        >
          {title}
        </Text>
        {description !== undefined && (
          <Text className="font-sans text-muted-foreground text-sm">{description}</Text>
        )}
      </View>
      <View
        testID="preview-sample"
        accessible
        accessibilityLabel={t('states.previewLabel')}
        pointerEvents="none"
        className="gap-3"
      >
        <View className="flex-row items-center gap-2 px-2">
          <Badge variant="secondary">
            <BadgeText>{t('states.previewBadge')}</BadgeText>
          </Badge>
          <Text className="font-sans text-muted-foreground flex-1 text-sm">
            {hint ?? t('states.previewHint')}
          </Text>
        </View>
        <View className="opacity-50" importantForAccessibility="no-hide-descendants">
          {children}
        </View>
      </View>
    </View>
  );
}
