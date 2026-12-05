import { useMockScenarioStore, type MockScenario } from '@/stores/mock-scenario-store';

import { NetworkError } from './errors';

export const MOCK_NOW = new Date('2026-12-05T19:00:00+07:00');

export async function mockResponse<T>(
  build: (scenario: MockScenario) => T,
  delayMs = 300,
): Promise<T> {
  const { scenario } = useMockScenarioStore.getState();
  if (scenario === 'loading') return new Promise(() => {});
  if (scenario === 'error') throw new NetworkError('mock');

  await new Promise<void>((resolve) => setTimeout(resolve, delayMs));
  return build(scenario);
}
