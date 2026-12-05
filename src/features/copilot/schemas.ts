import { z } from 'zod';

const points = z.array(z.number().nonnegative()).min(2);
const metric = z.enum(['energy', 'money']);
const deviceCost = z.object({
  id: z.string(),
  name: z.string(),
  cost: z.number().nonnegative(),
  estimated: z.boolean(),
});
const route = z.enum([
  '/bill',
  '/money',
  '/stats',
  '/stats/peers',
  '/stats/standby',
  '/plan',
  '/alerts',
]);

export const widgetSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('kpi'), metric, value: z.number().nonnegative() }),
  z.object({ kind: z.literal('donut'), rows: z.array(deviceCost).min(1) }),
  z.object({ kind: z.literal('area'), points }),
  z.object({ kind: z.literal('combo'), points, previous: points }),
  z.object({ kind: z.literal('table'), rows: z.array(deviceCost).min(1) }),
  z.object({
    kind: z.literal('devices'),
    rows: z.array(deviceCost).min(1),
    total: z.number().positive(),
  }),
  z.object({
    kind: z.literal('forecast'),
    cost: z.number(),
    tier: z.number().int(),
    date: z.iso.date(),
  }),
  z.object({ kind: z.literal('compare'), current: z.number(), previous: z.number().positive() }),
  z.object({
    kind: z.literal('peers'),
    deltaPct: z.number(),
    groupSize: z.number().int().positive(),
  }),
  z.object({ kind: z.literal('plan'), saved: z.number(), target: z.number().positive() }),
  z.object({ kind: z.literal('standby'), dailyKwh: z.number().nonnegative() }),
  z.object({
    kind: z.literal('watch'),
    items: z.array(z.object({ id: z.string(), label: z.string() })),
  }),
  z.object({ kind: z.literal('weather'), temp: z.number(), feels: z.number() }),
  z.object({ kind: z.literal('links'), routes: z.array(route).min(1) }),
]);
export type Widget = z.infer<typeof widgetSchema>;

const messageSchema = z.object({
  id: z.string(),
  role: z.enum(['user', 'assistant']),
  text: z.string(),
  widgets: z.array(widgetSchema),
  at: z.iso.datetime(),
  feedback: z.enum(['up', 'down']).nullable(),
  feedbackDetails: z
    .object({
      reason: z.enum(['incorrect', 'unclear', 'other']),
      includeConversation: z.boolean(),
    })
    .optional(),
});
export type Message = z.infer<typeof messageSchema>;

export const conversationsSchema = z.array(
  z.object({
    id: z.string(),
    title: z.string(),
    pinned: z.boolean(),
    updatedAt: z.iso.datetime(),
    messages: z.array(messageSchema),
  }),
);
export type Conversation = z.infer<typeof conversationsSchema>[number];
