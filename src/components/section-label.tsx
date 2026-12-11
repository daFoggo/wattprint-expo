import { Text } from '@/components/ui/text';

/** The label above a list group: sentence case, muted, one style on every screen. */
export function SectionLabel({ children }: { children: string }) {
  return (
    <Text
      size="sm"
      accessibilityRole="header"
      className="text-muted-foreground px-2 pt-2 font-semibold"
    >
      {children}
    </Text>
  );
}
