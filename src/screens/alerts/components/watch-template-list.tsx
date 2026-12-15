import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ActionRow, ListGroup } from '@/components/shared/list-group';
import { Text } from '@/components/ui/text';
import { type Template } from '@/features/alerts/templates';
import { watchTemplateGroups as groups } from '@/features/alerts/templates';

export function WatchTemplateList({
  templates,
  pickTemplate,
}: {
  templates: Template[];
  pickTemplate: (item: Template) => void;
}) {
  const { t } = useTranslation();
  return groups.map((group) => {
    const items = templates.filter((item) => item.group === group);
    return items.length ? (
      <View className="gap-1" key={group}>
        <Text size="sm" bold className="text-muted-foreground" accessibilityRole="header">
          {t(`alerts.add.groups.${group}`)}
        </Text>
        <ListGroup>
          {items.map((item) => (
            <ActionRow
              key={item.key}
              title={t(`alerts.add.templates.${item.key}.title`)}
              subtitle={t(`alerts.add.templates.${item.key}.hint`)}
              onPress={() => pickTemplate(item)}
            />
          ))}
        </ListGroup>
      </View>
    ) : null;
  });
}
