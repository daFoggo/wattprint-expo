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
  setScenario: (scenario: MockScenario) => void;
};

export const useMockScenarioStore = create<MockScenarioState>((set) => ({
  scenario: 'normal',
  setScenario: (scenario) => set({ scenario }),
}));
