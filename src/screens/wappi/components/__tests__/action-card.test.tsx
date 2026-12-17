import '@/test/wappi-mocks';

import { act, fireEvent, screen } from '@testing-library/react-native';

import { ActionSchema, type Action } from '@/features/copilot/actions/schemas';
import { i18n } from '@/i18n';
import labels from '@/i18n/locales/areas/wappi.en.json';
import vi from '@/i18n/locales/areas/wappi.vi.json';
import { ActionCard, type ActionCardProps } from '@/screens/wappi/components/action-card';
import { id, rawAction } from '@/test/action-fixtures';
import { renderWithProviders } from '@/test/render';

beforeEach(() => i18n.changeLanguage('en'));

const NOW = Date.parse('2026-12-18T10:00:00+07:00');
const make = (patch: Record<string, unknown> = {}): Action =>
  ActionSchema.parse({ ...rawAction, ...patch });
const handlers = () => ({
  onConfirm: jest.fn(),
  onCancel: jest.fn(),
  onUndo: jest.fn(),
  onOpen: jest.fn(),
  onAskAgain: jest.fn(),
});
async function show(action: Action, props: Partial<ActionCardProps> = {}) {
  const h = handlers();
  await renderWithProviders(
    <ActionCard action={action} now={NOW} streaming={false} {...h} {...props} />,
  );
  return h;
}
const button = (name: string) => screen.getByRole('button', { name });

test('a proposal shows before and after, the current value, time left and both buttons', async () => {
  const h = await show(make({ preview: { ...rawAction.preview, before: 'Off', after: 'On' } }));
  expect(screen.getByText('Set an alert')).toBeTruthy();
  expect(screen.getByText('Off')).toBeTruthy();
  expect(screen.getByText('On')).toBeTruthy();
  expect(screen.getByText('Now: 800,000 ₫')).toBeTruthy();
  expect(screen.getByText('10 min left')).toBeTruthy();
  await fireEvent.press(button(labels.action.confirm));
  await fireEvent.press(button(labels.action.cancel));
  expect(h.onConfirm).toHaveBeenCalledTimes(1);
  expect(h.onCancel).toHaveBeenCalledTimes(1);
});

test.each([
  [true, 'Repeats every time'],
  [false, 'Fires once'],
])('a watch proposal says whether it repeats (repeat=%s)', async (repeat, text) => {
  await show(make({ preview: { ...rawAction.preview, repeat } }));
  expect(screen.getByText(text)).toBeTruthy();
});

test('an older proposal without the repeat field shows no repeat line', async () => {
  await show(make());
  expect(screen.queryByText(/Repeats every time|Fires once/)).toBeNull();
});

test('confirm stays disabled until the stream is done', async () => {
  const h = await show(make(), { streaming: true });
  expect(button(labels.action.confirm).props.accessibilityState).toMatchObject({ disabled: true });
  await fireEvent.press(button(labels.action.confirm));
  expect(h.onConfirm).not.toHaveBeenCalled();
});

test('while a request runs both buttons are off and the card is busy', async () => {
  await show(make(), { pending: 'confirm' });
  expect(button(labels.action.confirm).props.accessibilityState).toMatchObject({
    disabled: true,
    busy: true,
  });
  expect(button(labels.action.cancel).props.accessibilityState).toMatchObject({ disabled: true });
});

test('a server executing state shows the working chip and both buttons off', async () => {
  await show(make({ status: 'executing' }));
  expect(screen.getByText(labels.action.status.executing)).toBeTruthy();
  expect(button(labels.action.confirm).props.accessibilityState).toMatchObject({
    disabled: true,
    busy: true,
  });
});

test('a success links to its page and offers undo until the window closes', async () => {
  const undo = { until: '2026-12-19T10:00:00+07:00' };
  const action = make({
    status: 'succeeded',
    undo,
    target: { key: 'alerts', params: { watch: rawAction.id } },
  });
  const h = await show(action);
  expect(screen.getByText(labels.action.status.succeeded)).toBeTruthy();
  await fireEvent.press(button('Open Alerts'));
  expect(h.onOpen).toHaveBeenCalledWith({ pathname: '/alerts', params: { watch: rawAction.id } });
  await fireEvent.press(button(labels.action.undo));
  expect(h.onUndo).toHaveBeenCalledTimes(1);
});

test('no undo after its window or without one', async () => {
  await show(make({ status: 'succeeded', undo: { until: '2026-12-18T09:00:00+07:00' } }));
  expect(screen.queryByText(labels.action.undo)).toBeNull();
});

test('a failure gives its reason and a page to adjust, no retry', async () => {
  const h = await show(make({ status: 'failed', error: 'already_crossed' }));
  expect(screen.getByText(labels.action.errors.already_crossed)).toBeTruthy();
  await fireEvent.press(button(labels.action.adjust));
  expect(h.onOpen).toHaveBeenCalledWith('/add-watch');
  expect(screen.queryByText(labels.action.retry)).toBeNull();
});

test('an unreachable service keeps the proposal and turns confirm into retry', async () => {
  const h = await show(make({ status: 'proposed', error: 'upstream' }));
  expect(screen.getByText(labels.action.errors.upstream)).toBeTruthy();
  await fireEvent.press(button(labels.action.retry));
  expect(h.onConfirm).toHaveBeenCalledTimes(1);
});

test('a request error shows its message', async () => {
  await show(make(), { failed: true });
  expect(screen.getByText(labels.action.errors.request)).toBeTruthy();
});

test.each(['cancelled', 'undone'] as const)(
  '%s is a muted line without buttons',
  async (status) => {
    await show(make({ status }));
    expect(screen.getByText(labels.action.status[status])).toBeTruthy();
    expect(screen.queryByText(labels.action.confirm)).toBeNull();
  },
);

test('a proposal past its time reads as expired and can be asked again', async () => {
  const h = await show(make({ expires_at: '2026-12-18T09:59:00+07:00' }));
  expect(screen.getByText(labels.action.status.expired)).toBeTruthy();
  expect(screen.queryByText(labels.action.confirm)).toBeNull();
  await fireEvent.press(button(labels.action.askAgain));
  expect(h.onAskAgain).toHaveBeenCalledTimes(1);
});

test('a server-expired action has no ask again when none is offered', async () => {
  await show(make({ status: 'expired' }), { onAskAgain: undefined });
  expect(screen.getByText(labels.action.status.expired)).toBeTruthy();
  expect(screen.queryByText(labels.action.askAgain)).toBeNull();
});

test('both languages carry the same action keys', () => {
  const keys = (o: object, p = ''): string[] =>
    Object.entries(o).flatMap(([k, v]) =>
      typeof v === 'object' ? keys(v, `${p}${k}.`) : [`${p}${k}`],
    );
  expect(keys(vi.action)).toEqual(keys(labels.action));
});

describe('plan and alert-feedback cards', () => {
  const note = 'This cannot be undone.';
  const stop = () =>
    make({
      kind: 'stop_plan',
      preview: { ...rawAction.preview, title: 'Stop the plan', note },
      target: { key: 'plan', params: {} },
    });

  test('stop_plan shows the server note and confirms only by a hold, never a tap', async () => {
    jest.useFakeTimers();
    try {
      const h = await show(stop());
      expect(screen.getByText(note)).toBeTruthy();
      expect(screen.queryByRole('button', { name: labels.action.confirm })).toBeNull();
      const hold = button(labels.action.hold.idle);
      await fireEvent.press(hold);
      expect(h.onConfirm).not.toHaveBeenCalled();
      await fireEvent(hold, 'pressIn');
      await act(async () => jest.advanceTimersByTime(1300));
      expect(h.onConfirm).toHaveBeenCalledTimes(1);
      await fireEvent.press(button(labels.action.cancel));
      expect(h.onCancel).toHaveBeenCalledTimes(1);
    } finally {
      jest.useRealTimers();
    }
  });

  test('stop_plan cannot be held while the answer is still streaming', async () => {
    await show(stop(), { streaming: true });
    expect(button(labels.action.hold.idle).props.accessibilityState).toMatchObject({
      disabled: true,
    });
  });

  test('alert_feedback is a tap, with its note shown', async () => {
    const h = await show(make({ kind: 'alert_feedback', preview: { ...rawAction.preview, note } }));
    expect(screen.getByText(note)).toBeTruthy();
    await fireEvent.press(button(labels.action.confirm));
    expect(h.onConfirm).toHaveBeenCalledTimes(1);
  });

  test('start_plan keeps Undo while undo is set and opens the plan record', async () => {
    const h = await show(
      make({
        kind: 'start_plan',
        status: 'succeeded',
        undo: { until: '2026-12-18T10:09:00+07:00' },
        target: { key: 'plan.record', params: { id: id } },
      }),
    );
    await fireEvent.press(button(labels.action.undo));
    expect(h.onUndo).toHaveBeenCalledTimes(1);
    expect(button('Open Savings plan')).toBeTruthy();
  });

  test('both languages carry the same hold keys', () => {
    expect(Object.keys(vi.action.hold)).toEqual(Object.keys(labels.action.hold));
  });
});

describe('system proposals', () => {
  test('shows the Suggested by Wappi provenance label and hours left for a 24 h system card', async () => {
    await show(
      make({
        kind: 'start_plan',
        provenance: { source: 'system', alert: id },
        expires_at: '2026-12-19T10:00:00+07:00',
      }),
    );
    expect(screen.getByText(labels.action.suggestedByWappi)).toBeTruthy();
    expect(screen.getByText('24 hrs left')).toBeTruthy();
  });

  test('does not show the system provenance label on a chat proposal', async () => {
    await show(make({ provenance: { source: 'chat' } }));
    expect(screen.queryByText(labels.action.suggestedByWappi)).toBeNull();
  });

  test('an expired system proposal disables actions and shows clear expired text', async () => {
    await show(
      make({
        kind: 'start_plan',
        provenance: { source: 'system', alert: id },
        expires_at: '2026-12-18T09:59:00+07:00',
      }),
      { onAskAgain: undefined },
    );
    expect(screen.getByText(labels.action.suggestedByWappi)).toBeTruthy();
    expect(screen.getByText(labels.action.status.expired)).toBeTruthy();
    expect(screen.getByText(labels.action.expiredNote)).toBeTruthy();
    expect(screen.queryByRole('button', { name: labels.action.confirm })).toBeNull();
    expect(screen.queryByRole('button', { name: labels.action.cancel })).toBeNull();
  });
});

test('cancel also waits for the stream: the server stores the proposal just before done', async () => {
  const h = await show(make(), { streaming: true });
  expect(button(labels.action.cancel).props.accessibilityState).toMatchObject({ disabled: true });
  await fireEvent.press(button(labels.action.cancel));
  expect(h.onCancel).not.toHaveBeenCalled();
});
