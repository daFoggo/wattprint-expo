import { Badge, BadgeText } from '@/components/ui/badge';

export type ConfidenceLevel = 'high' | 'medium' | 'low';

const CONFIDENCE_VARIANT = {
  high: 'success',
  medium: 'warning',
  low: 'secondary',
} as const;

export function ConfidenceBadge({ level, label }: { level: ConfidenceLevel; label: string }) {
  return (
    <Badge variant={CONFIDENCE_VARIANT[level]}>
      <BadgeText>{label}</BadgeText>
    </Badge>
  );
}
