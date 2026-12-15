export const deviceId = 'd456fac8-48dc-4b71-ac23-dae3f7971280';
export const planId = '73d82d53-b578-460e-b5e0-be66b705d8cf';
export const planRead = {
  id: planId,
  start_on: '2026-12-11',
  end_on: '2026-12-30',
  status: 'active',
  created_at: '2026-12-11T00:00:00Z',
  sigma: 2,
  bias: 0,
  model_version: 'ctx-v3',
  forecast_kwh: 420,
  actions: [
    {
      device_id: deviceId,
      label: 'Check fridge',
      key: 'fridge_check',
      kwh: 8,
      amount: 16000,
      baseline: 3,
      watts: null,
    },
  ],
  days: [],
};
