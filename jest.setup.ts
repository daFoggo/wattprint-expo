// FlashList measures its layout natively; this gives it a fixed size under Jest.
import '@shopify/flash-list/jestSetup';

// react-native-mmkv's index imports react-native-nitro-modules at load time, which needs the
// native TurboModule. MMKV itself switches to an in-memory mock under Jest (isTest()).
jest.mock('react-native-nitro-modules', () => ({ NitroModules: {} }));

// react-native-keyboard-controller ships its own Jest mock (plain View/ScrollView, no native module).
jest.mock('react-native-keyboard-controller', () =>
  jest.requireActual('react-native-keyboard-controller/jest'),
);

// Reanimated's native worklets runtime does not exist under Jest (not even its official mock loads), so hooks run on
// the JS thread and entering/exiting animations are inert chains. A test can still override this with its own mock.
jest.mock('react-native-reanimated', () => {
  const chain: object = new Proxy(() => chain, { get: () => () => chain });
  return {
    __esModule: true,
    default: {
      createAnimatedComponent: <T>(component: T) => component,
      View: jest.requireActual('react-native').View,
    },
    // Stable across renders like the real hook: an effect that lists it as a dependency must not rerun.
    useSharedValue: <T>(initial: T) => {
      const held = jest.requireActual('react').useRef(null);
      held.current ??= {
        value: initial,
        get: () => held.current.value,
        set: (v: T) => (held.current.value = v),
      };
      return held.current;
    },
    useReducedMotion: () => false,
    cancelAnimation: jest.fn(),
    useAnimatedStyle: (factory: () => object) => factory(),
    withTiming: <T>(value: T) => value,
    withRepeat: <T>(value: T) => value,
    useDerivedValue: <T>(factory: () => T) => {
      const { useRef } = jest.requireActual('react');
      const factoryRef = useRef(factory);
      factoryRef.current = factory;
      const held = useRef(null);
      held.current ??= {
        get: () => factoryRef.current(),
        get value() {
          return factoryRef.current();
        },
      };
      return held.current;
    },
    interpolate: (x: number, input: number[], output: number[]) => {
      const raw = output[0] + ((x - input[0]) / (input[1] - input[0])) * (output[1] - output[0]);
      const low = Math.min(output[0], output[1]);
      const high = Math.max(output[0], output[1]);
      return Math.min(Math.max(raw, low), high);
    },
    Extrapolation: { CLAMP: 'clamp' },
    Easing: { linear: 'linear', bezier: () => 'bezier' },
    FadeIn: chain,
    FadeOut: chain,
    SlideInDown: chain,
    SlideOutDown: chain,
    ZoomIn: chain,
    LinearTransition: chain,
    ReduceMotion: { System: 'system' },
  };
});

// The safe area insets come from a native view; this gives zero insets under Jest.
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);

// react-aria (used by @gluestack-ui/utils) probes window.visualViewport and window.screen.orientation
// at load time when NODE_ENV === 'test'. The React Native jest env defines `window` without `screen`.
const jestWindow = (globalThis as unknown as { window?: Record<string, unknown> }).window;
if (jestWindow && jestWindow.screen == null) jestWindow.screen = {};

// victory-native draws on a Skia canvas, which needs native code. Under Jest the chart is a host View
// that keeps its `data`, `yKeys` and `domain` props visible to tests and invokes its render child with
// synthetic points/scales so child series components can be asserted too.
jest.mock('victory-native', () => {
  const { View } = jest.requireActual('react-native');
  const { createElement } = jest.requireActual('react');
  type MockPoint = { x: number; xValue: unknown; y: number | null; yValue: unknown };
  return {
    CartesianChart: (props: Record<string, unknown>) => {
      const data = Array.isArray(props.data) ? (props.data as Record<string, unknown>[]) : [];
      const xKey = typeof props.xKey === 'string' ? props.xKey : 'x';
      const yKeys = Array.isArray(props.yKeys) ? (props.yKeys as string[]) : [];
      const points: Record<string, MockPoint[]> = {};
      for (const key of yKeys) {
        points[key] = data.map((row, index) => {
          const raw = row[key];
          return {
            x: index,
            xValue: row[xKey],
            y: typeof raw === 'number' && Number.isFinite(raw) ? raw : null,
            yValue: raw,
          };
        });
      }
      const chartBounds = { left: 0, right: 300, top: 0, bottom: 160 };
      const scale = (value: number) => value;
      const children =
        typeof props.children === 'function'
          ? props.children({
              points,
              chartBounds,
              xScale: scale,
              yScale: scale,
              xTicks: [],
              yTicks: [],
              canvasSize: { width: 300, height: 160 },
            })
          : null;
      return createElement(
        View,
        {
          testID: 'cartesian-chart',
          data: props.data,
          yKeys: props.yKeys,
          domain: props.domain,
        },
        children,
      );
    },
    Bar: () => null,
    Line: (props: Record<string, unknown>) =>
      createElement(
        View,
        {
          testID: 'victory-line',
          points: props.points,
          color: props.color,
          strokeWidth: props.strokeWidth,
        },
        props.children,
      ),
    Area: (props: Record<string, unknown>) =>
      createElement(
        View,
        {
          testID: 'victory-area',
          points: props.points,
          y0: props.y0,
          color: props.color,
          opacity: props.opacity,
        },
        props.children,
      ),
    AreaRange: (props: Record<string, unknown>) =>
      createElement(
        View,
        {
          testID: 'victory-area-range',
          upperPoints: props.upperPoints,
          lowerPoints: props.lowerPoints,
          color: props.color,
          opacity: props.opacity,
        },
        props.children,
      ),
    Scatter: (props: Record<string, unknown>) =>
      createElement(
        View,
        {
          testID: 'victory-scatter',
          points: props.points,
          radius: props.radius,
          color: props.color,
          opacity: props.opacity,
        },
        props.children,
      ),
  };
});

jest.mock('@shopify/react-native-skia', () => {
  const { View } = jest.requireActual('react-native');
  const { createElement } = jest.requireActual('react');
  return {
    DashPathEffect: (props: Record<string, unknown>) =>
      createElement(View, { testID: 'skia-dash', intervals: props.intervals }),
    // The avatar's canvas: the picture is drawn natively, so a test only sees the host view.
    Canvas: (props: Record<string, unknown>) =>
      createElement(View, { testID: props.testID, style: props.style }),
    Picture: () => null,
    Skia: {},
    ClipOp: {},
    PaintStyle: {},
    StrokeCap: {},
    StrokeJoin: {},
  };
});

// expo-notifications touches native modules and logs an Expo Go warning at import time.
jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 3, HIGH: 4 },
  DEFAULT_ACTION_IDENTIFIER: 'expo.modules.notifications.actions.DEFAULT',
  addNotificationReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  addPushTokenListener: jest.fn(() => ({ remove: jest.fn() })),
  clearLastNotificationResponse: jest.fn(),
  dismissAllNotificationsAsync: jest.fn(() => Promise.resolve()),
  getDevicePushTokenAsync: jest.fn(() => Promise.resolve({ type: 'android', data: '' })),
  getLastNotificationResponse: jest.fn(() => null),
  getPermissionsAsync: jest.fn(() =>
    Promise.resolve({
      status: 'undetermined',
      granted: false,
      canAskAgain: true,
      expires: 'never',
    }),
  ),
  requestPermissionsAsync: jest.fn(() =>
    Promise.resolve({ status: 'denied', granted: false, canAskAgain: true, expires: 'never' }),
  ),
  setNotificationChannelAsync: jest.fn(() => Promise.resolve(null)),
  setNotificationHandler: jest.fn(),
  unregisterForNotificationsAsync: jest.fn(() => Promise.resolve()),
}));
