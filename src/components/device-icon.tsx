import { SymbolView, type AndroidSymbol } from 'expo-symbols';
import { View } from 'react-native';
import { withUniwind } from 'uniwind';

const StyledSymbol = withUniwind(SymbolView);

const symbols: Readonly<Record<string, AndroidSymbol>> = {
  ac: 'ac_unit',
  water_heater: 'water_heater',
  fridge: 'kitchen',
  washer: 'local_laundry_service',
  rice_cooker: 'rice_bowl',
  tv: 'tv',
};

export function DeviceIcon({ type, size = 'md' }: { type: string; size?: 'md' | 'lg' }) {
  const known = Object.hasOwn(symbols, type);
  return (
    <View
      testID="device-icon"
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      className={`items-center justify-center rounded-2xl ${
        size === 'lg' ? 'size-20' : 'size-12'
      } ${known ? 'bg-grid/15' : 'bg-neutral/15'}`}
    >
      <StyledSymbol
        testID="device-symbol"
        name={{ android: known ? symbols[type] : 'more_horiz' }}
        size={size === 'lg' ? 40 : 24}
        tintColorClassName={known ? 'accent-grid' : 'accent-neutral'}
      />
    </View>
  );
}
