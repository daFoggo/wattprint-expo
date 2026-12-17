import { z } from 'zod';

const timestamp = z.iso.datetime({ offset: true }).transform((v) => Date.parse(v));

/** A list read item by item: one the client cannot read is dropped, never the whole answer. */
export const tolerantList = <T extends z.ZodType>(item: T) =>
  z.array(z.unknown()).transform((items) =>
    items.flatMap((raw) => {
      const parsed = item.safeParse(raw);
      return parsed.success ? [parsed.data] : [];
    }),
  );

/** A semantic deep link; each client maps `key` to its own routes (`targets.ts`). */
export const TargetSchema = z.object({
  key: z.string(),
  params: z.record(z.string(), z.unknown()).default({}),
});
export type Target = z.infer<typeof TargetSchema>;

export const ActionStatusSchema = z.enum([
  'proposed',
  'executing',
  'succeeded',
  'failed',
  'cancelled',
  'expired',
  'undone',
]);
export type ActionStatus = z.infer<typeof ActionStatusSchema>;

/** Server-computed card content (never model prose). */
const PreviewSchema = z.object({
  title: z.string(),
  label: z.string().nullish(),
  device: z.string().nullish(),
  before: z.string().nullish(),
  after: z.string().nullish(),
  value_now_text: z.string().nullish(),
  /** create_watch: fires again each time (true) or once (false); absent on older messages. */
  repeat: z.boolean().nullish(),
  /** The server's closing words for what cannot be taken back (stop a plan, mark an alert as fine). */
  note: z.string().nullish(),
});

const UndoSchema = z.object({ until: timestamp });

const ProvenanceSchema = z.object({
  source: z.string(),
});

export const ActionSchema = z
  .object({
    id: z.string(),
    kind: z.string(),
    status: ActionStatusSchema,
    preview: PreviewSchema,
    expires_at: timestamp,
    provenance: ProvenanceSchema.nullish().catch(null),
    result: z.record(z.string(), z.unknown()).nullish(),
    target: TargetSchema.nullish(),
    undo: UndoSchema.nullish().catch(null),
    error: z.string().nullish(),
  })
  .transform(({ expires_at, ...rest }) => ({ ...rest, expiresAt: expires_at }));
export type Action = z.infer<typeof ActionSchema>;

/** Body of POST /copilot/actions/{id}/confirm, cancel and undo. */
export const ActionResultSchema = z.object({
  id: z.string(),
  status: ActionStatusSchema,
  result: z.record(z.string(), z.unknown()).nullish(),
  undo: UndoSchema.nullish().catch(null),
  target: TargetSchema.nullish(),
  resources: z.array(z.string()).default([]),
  message: z.string().nullish(),
  error: z.string().nullish(),
  /** A new proposal the result offers (after start_plan: a budget alert); one this client cannot read is dropped. */
  follow_up: ActionSchema.nullish().catch(undefined),
});
export type ActionResult = z.infer<typeof ActionResultSchema>;

/** The `ui_command` event: a change that only touches this device. */
export const UiCommandSchema = z.object({
  id: z.string(),
  kind: z.enum(['navigate', 'set_theme', 'set_language']),
  target: TargetSchema.nullish(),
  value: z.string().nullish(),
  auto: z.boolean().default(false),
});
export type UiCommand = z.infer<typeof UiCommandSchema>;

export type ActionOp = 'confirm' | 'cancel' | 'undo';
