// Import this first, by itself: jest.mock only reaches modules required after it, and a side-effect
// import is the one kind lint's import ordering never moves.
jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn(), stream: jest.fn() } }));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), setParams: jest.fn() },
  useFocusEffect: jest.requireActual('react').useEffect,
  useIsFocused: () => true,
}));
jest.mock('@/hooks/use-tab-bar-inset', () => ({ useTabBarInset: () => 84 }));
jest.mock('expo-audio', () => ({
  requestRecordingPermissionsAsync: jest.fn(),
  RecordingPresets: { HIGH_QUALITY: {} },
}));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn() }));
