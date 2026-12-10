import { SymbolView, type AndroidSymbol } from 'expo-symbols';
import { View } from 'react-native';
import { withUniwind } from 'uniwind';

const StyledSymbol = withUniwind(SymbolView);

const symbols: Readonly<Record<string, AndroidSymbol>> = {
  always_on: 'outlet',
  ac: 'ac_unit',
  water_heater: 'water_heater',
  fridge: 'kitchen',
  fridge_freezer: 'kitchen',
  freezer: 'kitchen',
  washer: 'local_laundry_service',
  washing_machine: 'local_laundry_service',
  washer_dryer: 'local_laundry_service',
  tumble_dryer: 'dry_cleaning',
  rice_cooker: 'rice_bowl',
  tv: 'tv',
  television: 'tv',
  dishwasher: 'dishwasher',
  kettle: 'kettle',
  microwave: 'microwave',
  toaster: 'toast',
  hifi: 'speaker',
  computer: 'computer',
  router: 'router',
  electric_heater: 'mode_heat',
  electric_car: 'electric_car',
  lights: 'lightbulb',
  oven: 'oven',
  other: 'device_unknown',
  tier_near: 'payments',
  usage_anomaly: 'monitoring',
  standby_high: 'electric_bolt',
  unexplained_load: 'electric_bolt',
  alert: 'notifications',
};

export function DeviceIcon({ type, size = 'md' }: { type: string; size?: 'md' | 'lg' }) {
  const symbol = Object.hasOwn(symbols, type) ? symbols[type] : 'more_horiz';
  const known = type !== 'other' && symbol !== 'more_horiz';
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
        name={{ android: symbol }}
        size={size === 'lg' ? 40 : 24}
        tintColorClassName={known ? 'accent-grid' : 'accent-neutral'}
      />
    </View>
  );
}
