import { z } from 'zod';

import {
  ActionSchema,
  tolerantList,
  UiCommandSchema,
  type Action,
  type UiCommand,
} from '@/features/copilot/actions/schemas';

export const transcriptSchema = z.object({
  text: z.string(),
  language: z.string().nullable(),
  duration: z.number().nullable(),
});

// Reply and SSE shapes from the FastAPI copilot service.

/** Data tiering (hồ sơ §4.2): every answer says how its figures were obtained. */
const DataTierSchema = z.enum(['measured', 'document', 'estimated', 'inferred']);

const StepSchema = z.object({
  /** The backend tool behind the step (absent on answers stored before it was sent). */
  tool: z.string().optional(),
  label: z.string(),
  detail: z.string(),
});
type Step = z.infer<typeof StepSchema>;

/** A citation: an http(s) page or one of the app's own paths, nothing a link could run. */
const SourceSchema = z.object({
  title: z.string(),
  url: z.string().regex(/^(https?:\/\/|\/(?!\/))/),
});

/** Charts under an answer, built by the backend from the tools' results (never written by the model). */
export const WidgetSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('devices'),
    slices: z.array(z.object({ id: z.string(), label: z.string(), value: z.number() })),
  }),
  z.object({
    kind: z.literal('compare'),
    period: z.enum(['week', 'cycle']),
    /** `key` is the current period's day (yyyy-mm-dd); `previous` the same day of the period before. */
    data: z.array(z.object({ key: z.string(), current: z.number(), previous: z.number() })),
  }),
  z.object({
    kind: z.literal('forecast'),
    used: z.number(),
    /** The next tier's start, or the top of the current one; null in the last tier. */
    limit: z.number().nullable(),
    kwh: z.number(),
    vnd: z.number(),
  }),
  z.object({
    kind: z.literal('weather'),
    temp: z.number(),
    feels: z.number(),
    humidity: z.number(),
  }),
  /** Up to three of the device advice; `id` (`<deviceId>.<key>`) is the plan page's `?add=`. Older plans (a 14-day trial) no longer parse and drop. */
  z.object({
    kind: z.literal('plan'),
    actions: z.array(
      z.object({
        id: z.string(),
        key: z.string(),
        device: z.string(),
        params: z.record(z.string(), z.number()),
        kwh: z.number(),
        vnd: z.number(),
      }),
    ),
    kwh: z.number(),
    /** Each action's saving summed; the plan page prices them together. */
    vnd: z.number(),
  }),
  z.object({
    kind: z.literal('peers'),
    you: z.number(),
    median: z.number(),
    days: z.number(),
    homes: z.number(),
  }),
  z.object({
    kind: z.literal('standby'),
    watts: z.array(z.number()),
    kwh: z.number(),
    vnd: z.number().nullable(),
  }),
  z.object({
    kind: z.literal('links'),
    links: z.array(
      z.object({
        key: z.enum(['devices', 'bill', 'statistics', 'settings', 'alerts']),
        href: z.string(),
      }),
    ),
  }),
  /** A text2sql result: drawn as `type`, or a table (`columns`, `rows`) when it cannot be drawn as is. */
  z.object({
    kind: z.literal('chart'),
    type: z.enum(['line', 'area', 'bar', 'donut', 'kpi', 'table']),
    title: z.string().nullable(),
    labels: z.array(z.string()),
    series: z.array(
      z.object({
        label: z.string(),
        unit: z.string().nullable(),
        values: z.array(z.number().nullable()),
      }),
    ),
    columns: z.array(z.string()),
    rows: z.array(z.array(z.union([z.string(), z.number(), z.null()]))),
  }),
  /** The plan running now; `id` opens its record. `verdict` stays a string: a word this client lacks only loses its badge. */
  z.object({
    kind: z.literal('plan_progress'),
    id: z.string(),
    end_on: z.string(),
    days_measured: z.number(),
    days_left: z.number(),
    saved_kwh: z.number(),
    saved_vnd: z.number().nullable(),
    band_kwh: z.number().nullable(),
    verdict: z.string(),
    target_kwh: z.number(),
    target_vnd: z.number(),
  }),
  /** An alert Wappi just saved; its card links to the row on the alerts page. `endsAt` stays ISO. */
  z
    .object({
      kind: z.literal('watch'),
      id: z.string(),
      label: z.string(),
      op: z.enum(['gt', 'lt']),
      threshold: z.number(),
      unit: z.string(),
      value: z.number().nullable(),
      ends_at: z.iso.datetime({ offset: true }),
    })
    .transform(({ ends_at, ...rest }) => ({ ...rest, endsAt: ends_at })),
]);
export type Widget = z.infer<typeof WidgetSchema>;

const WidgetsSchema = tolerantList(WidgetSchema);

/** What left WattPrint for one answer: party and data ids, and how fine the home's figures were. */
const SentSchema = z.object({
  parties: z.array(z.string()),
  data: z.array(z.string()),
  detail: z.enum(['daily', 'hourly']).nullable(),
});

const ReplySchema = z.object({
  intent: z.string(),
  tier: DataTierSchema,
  steps: z.array(StepSchema),
  /** The read-only query behind the figures (text2sql), shown for transparency. */
  sql: z.string().nullable(),
  /** The answer; `[n]` cites `sources[n - 1]`. */
  text: z.string(),
  sources: z.array(SourceSchema),
  widgets: WidgetsSchema,
  followUps: z.array(z.string()),
  /** Absent on answers stored before the backend recorded it. */
  sent: SentSchema.nullish(),
  /** Proposals Wappi made in this answer, with their latest status; absent before the feature. */
  actions: tolerantList(ActionSchema).default([]),
  /** The device-only changes of this answer (kept in the backend's snake case). */
  ui_commands: tolerantList(UiCommandSchema).default([]),
});
export type Reply = z.infer<typeof ReplySchema>;

const timestamp = z.iso.datetime({ offset: true }).transform((v) => Date.parse(v));

export const conversationSummaryReadSchema = z.object({
  id: z.string(),
  title: z.string().nullable(),
  pinned: z.boolean(),
  updated_at: timestamp,
});

export const conversationReadSchema = conversationSummaryReadSchema.extend({
  messages: z.array(
    z.object({
      id: z.string(),
      role: z.enum(['user', 'assistant']),
      content: z.string(),
      reply: ReplySchema.nullable(),
      feedback: z.enum(['up', 'down']).nullable(),
      created_at: timestamp,
    }),
  ),
});

/** POST /copilot/chat's server-sent events. */
export const chatEventSchema = z.discriminatedUnion('event', [
  z.object({
    event: z.literal('meta'),
    data: z
      .object({ conversation_id: z.string(), message_id: z.string() })
      .transform(({ conversation_id, message_id }) => ({
        conversationId: conversation_id,
        messageId: message_id,
      })),
  }),
  z.object({ event: z.literal('step'), data: StepSchema }),
  z.object({ event: z.literal('token'), data: z.object({ text: z.string() }) }),
  z.object({
    event: z.literal('done'),
    data: z
      .object({ message_id: z.string(), reply: ReplySchema })
      .transform(({ message_id, ...rest }) => ({ ...rest, messageId: message_id })),
  }),
  z.object({ event: z.literal('action_proposal'), data: ActionSchema }),
  z.object({ event: z.literal('ui_command'), data: UiCommandSchema }),
  z.object({
    event: z.literal('error'),
    data: z.object({
      code: z.string(),
      message: z.string(),
      reply: ReplySchema.nullable(),
    }),
  }),
]);
export type ChatEvent = z.output<typeof chatEventSchema>;

export type Rating = 'up' | 'down' | null;
export type UserMessage = { id: string; role: 'user'; text: string };
export type AssistantMessage = {
  id: string;
  role: 'assistant';
  phase: 'thinking' | 'working' | 'streaming' | 'done' | 'stopped' | 'error';
  text: string;
  steps: Step[];
  /** Proposals, from `action_proposal` events while streaming and from the stored reply after. */
  actions?: Action[];
  uiCommands?: UiCommand[];
  reply?: Reply;
  feedback: Rating;
  error?: string;
  startedAt?: number;
  duration?: number;
};
export type Message = UserMessage | AssistantMessage;

export type Conversation = {
  id: string;
  title: string | null;
  pinned: boolean;
  updatedAt: number;
};

export function toConversation(read: z.infer<typeof conversationSummaryReadSchema>): Conversation {
  return { id: read.id, title: read.title, pinned: read.pinned, updatedAt: read.updated_at };
}

export function toMessages(read: z.infer<typeof conversationReadSchema>): Message[] {
  return read.messages.map((message) =>
    message.role === 'user'
      ? { id: message.id, role: 'user', text: message.content }
      : {
          id: message.id,
          role: 'assistant',
          phase: 'done',
          text: message.content,
          steps: message.reply?.steps ?? [],
          actions: message.reply?.actions,
          uiCommands: message.reply?.ui_commands,
          reply: message.reply ?? undefined,
          feedback: message.feedback,
        },
  );
}
