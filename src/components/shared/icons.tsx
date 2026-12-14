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

export const HomeIcon = createIcon({
  viewBox: '0 0 24 24',
  path: (
    <>
      <Path d="M3 10.5 12 3l9 7.5" {...strokeProps} />
      <Path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" {...strokeProps} />
    </>
  ),
});

export const BoltIcon = createIcon({
  viewBox: '0 0 24 24',
  path: <Path d="M13 2 4 14h7l-1 8 10-12h-7z" {...strokeProps} />,
});

export const ShieldIcon = createIcon({
  viewBox: '0 0 24 24',
  path: <Path d="M12 3 4 6v6c0 5 3.4 8.5 8 10 4.6-1.5 8-5 8-10V6z" {...strokeProps} />,
});

export const KeyIcon = createIcon({
  viewBox: '0 0 24 24',
  path: (
    <>
      <Circle cx="15.5" cy="8.5" r="4.5" {...strokeProps} />
      <Path d="m12.3 11.7-8.8 8.8" {...strokeProps} />
      <Path d="m6 18 2 2" {...strokeProps} />
      <Path d="m9 15 2 2" {...strokeProps} />
    </>
  ),
});

export const DevicesIcon = createIcon({
  viewBox: '0 0 24 24',
  path: (
    <>
      <Path
        d="M5 4h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"
        {...strokeProps}
      />
      <Path d="M2 20h20" {...strokeProps} />
    </>
  ),
});

export const ShieldLockIcon = createIcon({
  viewBox: '0 0 24 24',
  path: (
    <>
      <Path d="M12 3 4 6v6c0 5 3.4 8.5 8 10 4.6-1.5 8-5 8-10V6z" {...strokeProps} />
      <Path d="M9.5 12h5v4h-5z" {...strokeProps} />
      <Path d="M10.5 12v-1.5a1.5 1.5 0 0 1 3 0V12" {...strokeProps} />
    </>
  ),
});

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

export const DoneAllIcon = createIcon({
  viewBox: '0 0 24 24',
  path: (
    <>
      <Path d="M18 7 9.5 15.5 6 12" {...strokeProps} />
      <Path d="m22 7-8.5 8.5L12 14" {...strokeProps} />
    </>
  ),
});
