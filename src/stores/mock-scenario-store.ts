import { create } from 'zustand';

export const MOCK_SCENARIOS = [
  'normal',
  'loading',
  'error',
  'empty',
  'noHome',
  'daily',
  'viewer',
] as const;
export type MockScenario = (typeof MOCK_SCENARIOS)[number];

type MockScenarioState = {
  scenario: MockScenario;
  wappiConsent: boolean;
  setScenario: (scenario: MockScenario) => void;
  setWappiConsent: (wappiConsent: boolean) => void;
};

export const useMockScenarioStore = create<MockScenarioState>((set) => ({
  scenario: 'normal',
  wappiConsent: false,
  setScenario: (scenario) => set({ scenario }),
  setWappiConsent: (wappiConsent) => set({ wappiConsent }),
}));
