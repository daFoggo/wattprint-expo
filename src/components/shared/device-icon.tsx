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

// Colour says how much power the kind of appliance draws: amber 1 kW and up, emerald under 100 W,
// water blue for the rest. Red stays with severe alerts. A fixed table: no screen fetches anything.
const highPower = new Set([
  'ac',
  'water_heater',
  'electric_heater',
  'electric_car',
  'oven',
  'microwave',
  'toaster',
  'kettle',
  'tumble_dryer',
  'washer_dryer',
  'dishwasher',
]);
const lowPower = new Set(['router', 'lights', 'hifi', 'always_on']);

const tones = (type: string) =>
  highPower.has(type)
    ? { tile: 'bg-weather-clear/15', tint: 'accent-weather-clear' }
    : lowPower.has(type)
      ? { tile: 'bg-primary/10', tint: 'accent-primary-strong' }
      : { tile: 'bg-grid/15', tint: 'accent-grid' };

// `on` fills the tile for a device that is running now; `color` tints the tile with a chart slice's colour, so the row reads as that slice.
export function DeviceIcon({
  type,
  size = 'md',
  color,
  on,
}: {
  type: string;
  size?: 'sm' | 'md' | 'lg';
  color?: string;
  on?: boolean;
}) {
  const symbol = Object.hasOwn(symbols, type) ? symbols[type] : 'more_horiz';
  return (
    <View
      testID="device-icon"
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      className={`items-center justify-center overflow-hidden ${
        size === 'lg'
          ? 'size-20 rounded-2xl'
          : size === 'sm'
            ? 'size-8 rounded-lg'
            : 'size-12 rounded-2xl'
      } ${color ? '' : on ? 'bg-primary-strong' : tones(type).tile}`}
    >
      {color ? (
        <View className="absolute inset-0 opacity-15" style={{ backgroundColor: color }} />
      ) : null}
      <StyledSymbol
        testID="device-symbol"
        name={{ android: symbol }}
        size={size === 'lg' ? 40 : size === 'sm' ? 18 : 24}
        {...(color
          ? { tintColor: color }
          : {
              tintColorClassName: on ? 'accent-primary-foreground' : tones(type).tint,
            })}
      />
    </View>
  );
}
