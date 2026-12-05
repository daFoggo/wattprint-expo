import { useMockScenarioStore } from '@/stores/mock-scenario-store';

import { NetworkError } from './errors';
import { mockResponse } from './mock';

beforeEach(() => {
  useMockScenarioStore.getState().setScenario('normal');
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

test('builds the normal response after the default delay', async () => {
  const build = jest.fn((scenario) => scenario);
  const result = mockResponse(build);

  jest.advanceTimersByTime(299);
  expect(build).not.toHaveBeenCalled();
  jest.advanceTimersByTime(1);
  await expect(result).resolves.toBe('normal');
});

test('passes the scenario at request time to the builder', async () => {
  useMockScenarioStore.getState().setScenario('daily');
  const result = mockResponse((scenario) => scenario, 10);
  useMockScenarioStore.getState().setScenario('viewer');

  jest.advanceTimersByTime(10);
  await expect(result).resolves.toBe('daily');
});

test('rejects with a NetworkError in the error scenario', async () => {
  useMockScenarioStore.getState().setScenario('error');
  await expect(mockResponse(() => null)).rejects.toBeInstanceOf(NetworkError);
});

test('stays pending in the loading scenario', async () => {
  useMockScenarioStore.getState().setScenario('loading');
  const settled = jest.fn();
  void mockResponse(() => null).then(settled, settled);

  jest.advanceTimersByTime(10_000);
  await Promise.resolve();
  expect(settled).not.toHaveBeenCalled();
});
