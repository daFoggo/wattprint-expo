import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { postAction } from '@/features/copilot/api';
import { useActionMutations, useActionRunner } from '@/screens/wappi/use-action-mutations';
import { alertsKeys } from '@/features/alerts/queries';
import { copilotKeys } from '@/features/copilot/queries';
import type { Message } from '@/features/copilot/schemas';
import { id, rawAction } from '@/test/action-fixtures';
import { ActionResultSchema, ActionSchema } from '@/features/copilot/actions/schemas';
import { useSettledStore } from '@/stores/settled-actions-store';
import { createTestQueryClient } from '@/test/render';

jest.mock('@/features/copilot/api', () => ({ postAction: jest.fn() }));
jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));

const done = (status: string, extra = {}) =>
  ActionResultSchema.parse({ id, status, resources: ['watches'], message: 'ok', ...extra });

function setup() {
  const client = createTestQueryClient();
  const thread: Message[] = [
    {
      id: 'a',
      role: 'assistant',
      phase: 'done',
      text: '',
      steps: [],
      feedback: null,
      actions: [ActionSchema.parse(rawAction)],
    },
  ];
  client.setQueryData(copilotKeys.thread('h', 't'), thread);
  const invalidate = jest.spyOn(client, 'invalidateQueries').mockResolvedValue();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, invalidate, wrapper };
}

test('a double tap runs the requests one after the other', async () => {
  const { wrapper } = setup();
  const order: string[] = [];
  const release: (() => void)[] = [];
  jest.mocked(postAction).mockImplementation(
    (_id, op) =>
      new Promise((resolve) => {
        order.push(`start ${op}`);
        release.push(() => {
          order.push(`end ${op}`);
          resolve(done('succeeded'));
        });
      }),
  );
  const { result } = await renderHook(() => useActionMutations('h', 't', id), { wrapper });
  await act(async () => {
    result.current.confirm();
    result.current.confirm();
  });
  expect(order).toEqual(['start confirm']);
  await act(async () => release[0]());
  await waitFor(() => expect(order).toEqual(['start confirm', 'end confirm', 'start confirm']));
  await act(async () => release[1]());
});

test('sets the stored card first, then refreshes what the result names', async () => {
  const { client, invalidate, wrapper } = setup();
  jest.mocked(postAction).mockResolvedValue(
    done('succeeded', {
      undo: { until: '2026-12-19T10:00:00+07:00' },
      target: { key: 'alerts', params: { watch: id } },
    }),
  );
  const { result } = await renderHook(() => useActionMutations('h', 't', id), { wrapper });
  await act(async () => result.current.confirm());
  await waitFor(() => expect(invalidate).toHaveBeenCalled());
  const [row] = client.getQueryData<Message[]>(copilotKeys.thread('h', 't'))!;
  expect(row.role === 'assistant' && row.actions?.[0]).toMatchObject({
    status: 'succeeded',
    undo: { until: Date.parse('2026-12-19T10:00:00+07:00') },
  });
  expect(invalidate).toHaveBeenCalledWith({ queryKey: alertsKeys.watches('h') });
});

test('a refused confirm keeps the card and exposes the error', async () => {
  const { client, wrapper } = setup();
  jest.mocked(postAction).mockRejectedValue(new Error('boom'));
  const { result } = await renderHook(() => useActionMutations('h', 't', id), { wrapper });
  await act(async () => result.current.confirm());
  await waitFor(() => expect(result.current.error).toBeTruthy());
  const [row] = client.getQueryData<Message[]>(copilotKeys.thread('h', 't'))!;
  expect(row.role === 'assistant' && row.actions?.[0].status).toBe('proposed');
});

test('the voice runner serialises a spoken and a tapped confirm and refreshes the alerts', async () => {
  const { wrapper, invalidate } = setup();
  const order: string[] = [];
  const release: (() => void)[] = [];
  jest.mocked(postAction).mockImplementation(
    (_id, op) =>
      new Promise((resolve) => {
        order.push(`start ${op}`);
        release.push(() => resolve(done('succeeded')));
      }),
  );
  const { result } = await renderHook(() => useActionRunner('h'), { wrapper });
  let first: Promise<unknown> | undefined;
  let second: Promise<unknown> | undefined;
  await act(async () => {
    first = result.current.run(id, 't', 'confirm');
    second = result.current.run(id, 't', 'confirm');
  });
  expect(order).toEqual(['start confirm']);
  await act(async () => release[0]());
  await waitFor(() => expect(order).toEqual(['start confirm', 'start confirm']));
  await act(async () => release[1]());
  await expect(Promise.all([first, second])).resolves.toHaveLength(2);
  expect(invalidate).toHaveBeenCalledWith({ queryKey: alertsKeys.watches('h') });
});

test('a follow-up proposal in the result joins the answer once, after its card', async () => {
  const { client, wrapper } = setup();
  const next = { ...rawAction, id: 'follow' };
  jest.mocked(postAction).mockResolvedValue(done('succeeded', { follow_up: next }));
  const { result } = await renderHook(() => useActionMutations('h', 't', id), { wrapper });
  await act(async () => result.current.confirm());
  await act(async () => result.current.confirm());
  await waitFor(() => expect(result.current.pending).toBeUndefined());
  const [row] = client.getQueryData<Message[]>(copilotKeys.thread('h', 't'))!;
  expect(row.role === 'assistant' && row.actions?.map((a) => a.id)).toEqual([id, 'follow']);
});

test('a card that went through is told to the pages behind the chat', async () => {
  const { wrapper } = setup();
  useSettledStore.getState().clear();
  jest.mocked(postAction).mockResolvedValue(done('succeeded', { result: { watch_id: 'w1' } }));
  const action = ActionSchema.parse(rawAction);
  const { result } = await renderHook(() => useActionMutations('h', 't', id, action), { wrapper });
  await act(async () => result.current.confirm());
  await waitFor(() => expect(useSettledStore.getState().items).toHaveLength(1));
  expect(useSettledStore.getState().items[0]).toMatchObject({ id, ref: 'w1', undone: false });
});

test('a voice confirm settles the card like a tap, and its undo removes the row', async () => {
  const { wrapper } = setup();
  useSettledStore.getState().clear();
  jest
    .mocked(postAction)
    .mockResolvedValueOnce(done('succeeded', { result: { watch_id: 'w1' } }))
    .mockResolvedValueOnce(done('undone', { result: { watch_id: 'w1' } }));
  const { result } = await renderHook(() => useActionRunner('h'), { wrapper });
  await act(async () => void (await result.current.run(id, 't', 'confirm')));
  expect(useSettledStore.getState().items[0]).toMatchObject({ id, ref: 'w1', undone: false });
  await act(async () => void (await result.current.run(id, 't', 'undo')));
  expect(useSettledStore.getState().items[0]).toMatchObject({ id, ref: 'w1', undone: true });
});

test('a voice run for a card the thread does not hold settles nothing', async () => {
  const { wrapper } = setup();
  useSettledStore.getState().clear();
  jest.mocked(postAction).mockResolvedValue(done('succeeded', { result: { watch_id: 'w1' } }));
  const { result } = await renderHook(() => useActionRunner('h'), { wrapper });
  await act(async () => void (await result.current.run(id, 'other-thread', 'confirm')));
  expect(useSettledStore.getState().items).toEqual([]);
});
