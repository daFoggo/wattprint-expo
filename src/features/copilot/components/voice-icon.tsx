import { SymbolView } from 'expo-symbols';
import { withUniwind } from 'uniwind';

const StyledSymbol = withUniwind(SymbolView);

const icons = {
  record: { android: 'mic', ios: 'mic.fill' },
  mode: { android: 'headphones', ios: 'headphones' },
  read: { android: 'volume_up', ios: 'speaker.wave.2.fill' },
  stop: { android: 'stop', ios: 'stop.fill' },
  copy: { android: 'content_copy', ios: 'document.on.document' },
  copied: { android: 'check', ios: 'checkmark' },
  good: { android: 'thumb_up', ios: 'hand.thumbsup' },
  bad: { android: 'thumb_down', ios: 'hand.thumbsdown' },
  sent: { android: 'upload', ios: 'square.and.arrow.up' },
} as const;

export function VoiceIcon({
  action,
  variant = 'default',
}: {
  action: keyof typeof icons;
  variant?: 'default' | 'primary';
}) {
  return (
    <StyledSymbol
      accessible={false}
      name={icons[action]}
      size={22}
      tintColorClassName={variant === 'primary' ? 'accent-primary-foreground' : 'accent-foreground'}
    />
  );
}
