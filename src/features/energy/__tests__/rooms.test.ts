import { roomSpending, type RoomDevice } from '@/features/energy/rooms';

const device = (
  id: string,
  room: string | null,
  monthAmount: number,
  forecastRemaining: number | null = null,
): RoomDevice => ({
  id,
  name: id,
  room,
  type: 'unknown',
  monthKwh: monthAmount / 1000,
  monthAmount,
  forecastRemaining,
});

describe('roomSpending', () => {
  test('is by device when no device has a room', () => {
    const got = roomSpending([device('Kettle', null, 5), device('Fridge', null, 9)]);
    expect(got.byRoom).toBe(false);
    expect(got.data.map((c) => c.label)).toEqual(['Fridge', 'Kettle']);
  });

  test('groups devices that share a room and names a lone device by its room', () => {
    const got = roomSpending([
      device('Kettle', 'Kitchen', 5, 2),
      device('Oven', 'Kitchen', 7, 3),
      device('TV', 'Living room', 3, 1),
      device('Other', null, 20, null),
      device('Off', 'Kitchen', 0, 0),
    ]);
    expect(got.byRoom).toBe(true);
    expect(got.data.map((c) => [c.label, c.value, c.forecastRemaining])).toEqual([
      ['Other', 20, null],
      ['Kitchen', 12, 5],
      ['Living room', 3, 1],
    ]);
    expect(got.data[1].children?.map((c) => [c.label, c.forecastRemaining])).toEqual([
      ['Oven', 3],
      ['Kettle', 2],
    ]);
  });

  test('returns null forecast for a room when any child device lacks a forecast', () => {
    const got = roomSpending([
      device('AC', 'Bedroom', 300_000, 120_000),
      device('Fan', 'Bedroom', 50_000, null),
    ]);
    expect(got.byRoom).toBe(true);
    expect(got.data[0].label).toBe('Bedroom');
    expect(got.data[0].value).toBe(350_000);
    expect(got.data[0].forecastRemaining).toBeNull();
    expect(got.data[0].children?.map((c) => [c.label, c.forecastRemaining])).toEqual([
      ['AC', 120_000],
      ['Fan', null],
    ]);
  });
});

describe('roomSpending with a lone device in a room', () => {
  test('stays by device: no room opens into devices', () => {
    const got = roomSpending([device('Kettle', 'Kitchen', 5), device('Fridge', null, 9)]);
    expect(got.byRoom).toBe(false);
    expect(got.data.map((c) => c.label)).toEqual(['Fridge', 'Kettle']);
  });

  test('drops a device that spent 0, so its roommate is lone and named by the device', () => {
    const got = roomSpending([
      device('Kettle', 'Kitchen', 5),
      device('Off', 'Kitchen', 0),
      device('Fridge', null, 9),
    ]);
    expect(got.byRoom).toBe(false);
    expect(got.data.map((c) => c.label)).toEqual(['Fridge', 'Kettle']);
  });
});
