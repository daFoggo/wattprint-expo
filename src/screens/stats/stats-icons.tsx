import { Circle, Path } from 'react-native-svg';

import { createIcon } from '@/components/ui/icon';

// gluestack's createIcon overrides a Path without fill="none" and stroke="currentColor".
const strokeProps = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

export const UsageIcon = createIcon({
  viewBox: '0 0 24 24',
  path: (
    <>
      <Path d="M4 20h16" {...strokeProps} />
      <Path d="M7 20v-7" {...strokeProps} />
      <Path d="M12 20V7" {...strokeProps} />
      <Path d="M17 20v-10" {...strokeProps} />
    </>
  ),
});

export const PeersIcon = createIcon({
  viewBox: '0 0 24 24',
  path: (
    <>
      <Circle cx="9" cy="8" r="3" {...strokeProps} />
      <Path d="M3 19a6 6 0 0 1 12 0" {...strokeProps} />
      <Circle cx="17" cy="9" r="2.5" {...strokeProps} />
      <Path d="M16 19h5a4.5 4.5 0 0 0-4.5-4.5" {...strokeProps} />
    </>
  ),
});

export const StandbyIcon = createIcon({
  viewBox: '0 0 24 24',
  path: (
    <>
      <Path d="M12 3v8" {...strokeProps} />
      <Path d="M18.36 6.64a9 9 0 1 1-12.73 0" {...strokeProps} />
    </>
  ),
});

export const RoomsIcon = createIcon({
  viewBox: '0 0 24 24',
  path: (
    <>
      <Path
        d="M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"
        {...strokeProps}
      />
      <Path d="M12 4v16" {...strokeProps} />
      <Path d="M12 12h9" {...strokeProps} />
    </>
  ),
});
