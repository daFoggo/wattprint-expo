import { MOCK_NOW } from '@/lib/mock';

import { conversationsSchema, type Widget } from './schemas';

// Snapshot of the corresponding household mock figures. Feature slices do not import one another.
const costs = [
  { id: 'bedroom-ac', name: 'Điều hòa phòng ngủ', cost: 318_000, estimated: false },
  { id: 'water-heater', name: 'Bình nóng lạnh', cost: 146_000, estimated: true },
  { id: 'fridge', name: 'Tủ lạnh', cost: 103_000, estimated: false },
];
const recentKwh = [12.4, 15.3, 16.1, 11.9, 15.1, 13.9, 14.4];
export const widgetSamples = {
  kpi: { kind: 'kpi', metric: 'energy', value: 312 },
  donut: {
    kind: 'donut',
    rows: [...costs, { id: 'other', name: 'wappi.widget.other', cost: 275_000, estimated: false }],
  },
  area: { kind: 'area', points: recentKwh },
  combo: { kind: 'combo', points: recentKwh, previous: recentKwh.map((value) => value / 0.95) },
  table: { kind: 'table', rows: costs },
  devices: { kind: 'devices', rows: costs, total: 842_076 },
  forecast: { kind: 'forecast', cost: 1_331_285, tier: 6, date: '2026-12-11' },
  compare: { kind: 'compare', current: 312, previous: 312 / 0.95 },
  peers: { kind: 'peers', deltaPct: -12, groupSize: 126 },
  plan: { kind: 'plan', saved: 18_000, target: 41_000 },
  standby: { kind: 'standby', dailyKwh: 1.01 },
  watch: { kind: 'watch', items: [{ id: 'watch-daily', label: 'Điện dùng mỗi ngày' }] },
  weather: { kind: 'weather', temp: 31, feels: 35 },
  links: { kind: 'links', routes: ['/bill', '/stats', '/plan'] },
} satisfies { [K in Widget['kind']]: Extract<Widget, { kind: K }> };

export const demoThreadId = 'device-spending';
export const demoQuestionId = 'demo-question';
const at = MOCK_NOW.toISOString();

export const conversations = conversationsSchema.parse([
  {
    id: demoThreadId,
    title: '',
    pinned: false,
    updatedAt: at,
    messages: [
      {
        id: demoQuestionId,
        role: 'user',
        text: 'wappi.suggest.devices',
        widgets: [],
        at,
        feedback: null,
      },
      {
        id: 'demo-answer',
        role: 'assistant',
        text: 'wappi.reply.devices',
        widgets: [widgetSamples.devices],
        at,
        feedback: null,
      },
    ],
  },
]);
