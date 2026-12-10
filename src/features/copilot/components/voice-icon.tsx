import { SymbolView } from 'expo-symbols';
import { withUniwind } from 'uniwind';

const StyledSymbol = withUniwind(SymbolView);

const icons = {
  record: { android: 'mic', ios: 'mic.fill' },
  mode: { android: 'headphones', ios: 'headphones' },
  read: { android: 'volume_up', ios: 'speaker.wave.2.fill' },
  stop: { android: 'stop', ios: 'stop.fill' },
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
