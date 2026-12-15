import { apiClient } from '@/lib/auth/session';
import { fetchActivity, fetchOverview, fetchTodayUsual } from '@/features/energy/api';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));
const request = jest.mocked(apiClient.request);
const now = Date.parse('2026-12-10T18:00:00Z');
const id = 'd456fac8-48dc-4b71-ac23-dae3f7971280';
beforeEach(() => request.mockReset());

test('reads live meter watts and today’s energy', async () => {
  request.mockImplementation(async (_path, options) =>
    options.schema.parse({
      live: { ts: '2026-12-10T18:00:00Z', watts: 1560 },
      today: { kwh: 5 },
    }),
  );
  expect(await fetchOverview()).toEqual({ watts: 1560, todayKwh: 5 });
});

test('compares completed hours of the same ICT day', async () => {
  request.mockImplementation(async (_path, options) =>
    options.schema.parse([
      { ts: '2026-12-10T16:00:00Z', p50: 7, kwh: 1 },
      { ts: '2026-12-10T17:00:00Z', p50: 4, kwh: 5 },
      { ts: '2026-12-10T18:00:00Z', p50: 10, kwh: null },
    ]),
  );
  expect(await fetchTodayUsual(now)).toEqual({ actual: 5, expected: 4 });
  expect(request).toHaveBeenCalledWith(
    expect.stringMatching(/from=2026-12-10T17%3A00.*to=2026-12-10T18%3A00/),
    expect.anything(),
  );
});

test('keeps activity from the previous day inside the API’s 24-hour window', async () => {
  request.mockImplementation(async (_path, options) =>
    options.schema.parse([
      {
        start: now - 4_000_000,
        end: now - 1,
        kwh: 2,
        device: id,
        name: 'Washer',
        room: null,
        type: 'washer',
      },
      {
        start: now - 50,
        end: null,
        kwh: 0.1,
        device: id,
        name: 'Washer',
        room: null,
        type: 'washer',
      },
      {
        start: now - 7_000_000,
        end: now - 6_000_000,
        kwh: 1,
        device: id,
        name: 'Washer',
        room: null,
        type: 'washer',
      },
    ]),
  );
  expect((await fetchActivity()).map(({ at }) => at)).toEqual([now - 1, now - 50, now - 6_000_000]);
});
