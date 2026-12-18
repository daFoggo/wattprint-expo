import { apiClient } from '@/lib/auth/session';
import { ApiError } from '@/lib/errors';
import { DAY_MS, vnMidnight } from '@/lib/time';
import { fetchAwayPeriods } from '@/features/energy/api';
import {
  awayBandsForDays,
  awayBandsForPeriodPoints,
  awayBandsForPoints,
  awayBandsInRange,
  isMostlyAway,
} from '@/features/energy/away';
import { awayPeriodReadSchema, toAwayPeriod, type AwayPeriod } from '@/features/energy/schemas';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));
const request = jest.mocked(apiClient.request);

beforeEach(() => request.mockReset());

describe('awayPeriodReadSchema', () => {
  test('parses valid away periods, defaults kind, and ignores unknown fields', () => {
    const parsed = awayPeriodReadSchema.parse({
      start: '2026-12-16T00:00:00+07:00',
      end: '2026-12-18T00:00:00+07:00',
      confidence: 0.92,
      extra_field: 'ignored',
    });

    expect(parsed).toEqual({
      start: '2026-12-16T00:00:00+07:00',
      end: '2026-12-18T00:00:00+07:00',
      kind: 'away',
      confidence: 0.92,
    });
    expect(toAwayPeriod(parsed)).toEqual({
      start: Date.parse('2026-12-16T00:00:00+07:00'),
      end: Date.parse('2026-12-18T00:00:00+07:00'),
      kind: 'away',
      confidence: 0.92,
    });
  });

  test('rejects naive timestamps and out-of-range confidence', () => {
    expect(() =>
      awayPeriodReadSchema.parse({
        start: '2026-12-16T00:00:00',
        end: '2026-12-18T00:00:00+07:00',
        confidence: 0.9,
      }),
    ).toThrow();

    expect(() =>
      awayPeriodReadSchema.parse({
        start: '2026-12-16T00:00:00+07:00',
        end: '2026-12-18T00:00:00+07:00',
        confidence: 1.2,
      }),
    ).toThrow();

    expect(() =>
      awayPeriodReadSchema.parse({
        start: '2026-12-16T00:00:00+07:00',
        end: '2026-12-18T00:00:00+07:00',
        confidence: -0.1,
      }),
    ).toThrow();
  });
});

describe('fetchAwayPeriods', () => {
  const now = Date.parse('2026-12-18T03:00:00Z');

  test('requests /energy/away with aware 90-day window and maps timestamps', async () => {
    request.mockImplementation(async (_path, options) =>
      options.schema.parse([
        {
          start: '2026-12-16T00:00:00+07:00',
          end: '2026-12-18T00:00:00+07:00',
          kind: 'away',
          confidence: 0.85,
          source: 'standby_model',
        },
      ]),
    );

    const periods = await fetchAwayPeriods(now);

    expect(request).toHaveBeenCalledWith(
      `/energy/away?since=${encodeURIComponent(new Date(now - 90 * DAY_MS).toISOString())}&until=${encodeURIComponent(new Date(now).toISOString())}`,
      expect.objectContaining({ schema: expect.anything() }),
    );
    expect(periods).toEqual([
      {
        start: Date.parse('2026-12-16T00:00:00+07:00'),
        end: Date.parse('2026-12-18T00:00:00+07:00'),
        kind: 'away',
        confidence: 0.85,
      },
    ]);
  });

  test('propagates API errors without returning fallback data', async () => {
    request.mockRejectedValueOnce(new ApiError(503, 'unavailable', null));
    await expect(fetchAwayPeriods(now)).rejects.toThrow(ApiError);
  });
});

describe('awayBandsInRange', () => {
  const rangeStart = vnMidnight('2026-12-10');
  const rangeEnd = vnMidnight('2026-12-20'); // 10-day window

  const period = (from: string, to: string): AwayPeriod => ({
    start: vnMidnight(from),
    end: vnMidnight(to),
    kind: 'away',
    confidence: 0.9,
  });

  test('returns empty array when periods are missing, empty, or outside range', () => {
    expect(awayBandsInRange(undefined, rangeStart, rangeEnd)).toEqual([]);
    expect(awayBandsInRange([], rangeStart, rangeEnd)).toEqual([]);
    expect(awayBandsInRange([period('2026-12-01', '2026-12-10')], rangeStart, rangeEnd)).toEqual(
      [],
    );
    expect(awayBandsInRange([period('2026-12-20', '2026-12-22')], rangeStart, rangeEnd)).toEqual(
      [],
    );
  });

  test('returns empty array for empty or inverted ranges and inverted periods', () => {
    expect(awayBandsInRange([period('2026-12-12', '2026-12-14')], rangeEnd, rangeStart)).toEqual(
      [],
    );
    expect(awayBandsInRange([period('2026-12-14', '2026-12-12')], rangeStart, rangeEnd)).toEqual(
      [],
    );
  });

  test('normalizes a period inside the range', () => {
    expect(awayBandsInRange([period('2026-12-16', '2026-12-18')], rangeStart, rangeEnd)).toEqual([
      { start: 0.6, end: 0.8 },
    ]);
  });

  test('clips periods partly outside the left, right, or both edges', () => {
    expect(awayBandsInRange([period('2026-12-08', '2026-12-12')], rangeStart, rangeEnd)).toEqual([
      { start: 0, end: 0.2 },
    ]);
    expect(awayBandsInRange([period('2026-12-18', '2026-12-23')], rangeStart, rangeEnd)).toEqual([
      { start: 0.8, end: 1 },
    ]);
    expect(awayBandsInRange([period('2026-12-01', '2026-12-25')], rangeStart, rangeEnd)).toEqual([
      { start: 0, end: 1 },
    ]);
  });

  test('sorts disjoint periods and merges overlapping or touching periods', () => {
    const bands = awayBandsInRange(
      [
        period('2026-12-16', '2026-12-18'),
        period('2026-12-11', '2026-12-13'),
        period('2026-12-13', '2026-12-14'),
      ],
      rangeStart,
      rangeEnd,
    );
    expect(bands).toEqual([
      { start: 0.1, end: 0.4 },
      { start: 0.6, end: 0.8 },
    ]);
  });
});

describe('awayBandsForDays and awayBandsForPoints', () => {
  const dec16To17: AwayPeriod = {
    start: vnMidnight('2026-12-16'),
    end: vnMidnight('2026-12-18'),
    kind: 'away',
    confidence: 0.9,
  };

  test('awayBandsForDays includes an away period ending on the last displayed day', () => {
    // 4 days: Dec 14, 15, 16, 17 -> span is Dec 14 00:00 to Dec 18 00:00
    expect(awayBandsForDays([dec16To17], '2026-12-14', '2026-12-17')).toEqual([
      { start: 0.5, end: 1 },
    ]);
    expect(awayBandsForDays([dec16To17], undefined, '2026-12-17')).toEqual([]);
  });

  test('awayBandsForPoints clips to point timestamps and returns empty for < 2 points', () => {
    const points = [
      { ts: vnMidnight('2026-12-15') },
      { ts: vnMidnight('2026-12-17') },
      { ts: vnMidnight('2026-12-19') },
    ];
    expect(awayBandsForPoints([dec16To17], points)).toEqual([{ start: 0.25, end: 0.75 }]);
    expect(awayBandsForPoints([dec16To17], [{ ts: vnMidnight('2026-12-16') }])).toEqual([]);
  });
});

describe('awayBandsForDays line layout', () => {
  const period = (from: string, to: string): AwayPeriod => ({
    start: vnMidnight(from),
    end: vnMidnight(to),
    kind: 'away',
    confidence: 0.9,
  });

  test('centres each day on its point i/(n-1) and clips at the plot edges', () => {
    // 5 days (Dec 14-18); away on Dec 16 only = point 2 of 4 => [1.5/4, 2.5/4].
    expect(
      awayBandsForDays([period('2026-12-16', '2026-12-17')], '2026-12-14', '2026-12-18', 'line'),
    ).toEqual([{ start: 0.375, end: 0.625 }]);
    // first and last day are clipped to the plot.
    expect(
      awayBandsForDays([period('2026-12-14', '2026-12-15')], '2026-12-14', '2026-12-18', 'line'),
    ).toEqual([{ start: 0, end: 0.125 }]);
    expect(
      awayBandsForDays([period('2026-12-18', '2026-12-19')], '2026-12-14', '2026-12-18', 'line'),
    ).toEqual([{ start: 0.875, end: 1 }]);
  });

  test('keeps bar slots as before and returns none for a single-day line', () => {
    expect(
      awayBandsForDays([period('2026-12-16', '2026-12-17')], '2026-12-14', '2026-12-18'),
    ).toEqual([{ start: 0.4, end: 0.6 }]);
    expect(
      awayBandsForDays([period('2026-12-16', '2026-12-17')], '2026-12-16', '2026-12-16', 'line'),
    ).toEqual([]);
  });
});

describe('awayBandsForPeriodPoints', () => {
  // Four weekly points: Dec 1-7, 8-14, 15-21, 22-28.
  const weeks = [
    { first: '2026-12-01', last: '2026-12-07' },
    { first: '2026-12-08', last: '2026-12-14' },
    { first: '2026-12-15', last: '2026-12-21' },
    { first: '2026-12-22', last: '2026-12-28' },
  ];
  const away = (from: string, to: string): AwayPeriod => ({
    start: vnMidnight(from),
    end: vnMidnight(to),
    kind: 'away',
    confidence: 0.9,
  });

  test('marks every point whose period has an away day, centred on i/(n-1)', () => {
    // One away day in week 2 (index 1): band around point 1 of 3.
    expect(awayBandsForPeriodPoints([away('2026-12-10', '2026-12-11')], weeks)).toEqual([
      { start: 0.5 / 3, end: 1.5 / 3 },
    ]);
  });

  test('merges neighbouring points, clips at the edges, and returns none without away or points', () => {
    expect(awayBandsForPeriodPoints([away('2026-12-05', '2026-12-16')], weeks)).toEqual([
      { start: 0, end: 2.5 / 3 },
    ]);
    expect(awayBandsForPeriodPoints([away('2026-12-26', '2026-12-27')], weeks)).toEqual([
      { start: 2.5 / 3, end: 1 },
    ]);
    expect(awayBandsForPeriodPoints([], weeks)).toEqual([]);
    expect(awayBandsForPeriodPoints([away('2026-12-10', '2026-12-11')], weeks.slice(0, 1))).toEqual(
      [],
    );
  });
});

describe('isMostlyAway', () => {
  test('is true only when merged bands cover at least half the range', () => {
    expect(isMostlyAway([])).toBe(false);
    expect(isMostlyAway([{ start: 0.1, end: 0.4 }])).toBe(false);
    expect(isMostlyAway([{ start: 0.5, end: 1 }])).toBe(true);
    expect(
      isMostlyAway([
        { start: 0, end: 0.3 },
        { start: 0.5, end: 0.7 },
      ]),
    ).toBe(true);
    expect(isMostlyAway([{ start: 0, end: 1 }])).toBe(true);
  });
});
