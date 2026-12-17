import { ContractError, NetworkError } from '@/lib/errors';
import { readSseEvents, type RawSseEvent } from '@/lib/sse';
import { ActionResultSchema, type ActionResult } from '@/features/copilot/actions/schemas';

function parseActionEvent(raw: RawSseEvent): ActionResult | undefined {
  if (raw.event !== 'action_result') return undefined;
  const parsed = ActionResultSchema.safeParse(raw.data);
  if (!parsed.success) throw parsed.error;
  return parsed.data;
}

/** Reads the single `action_result` event from `GET /copilot/actions/{id}/events`. */
export async function readActionResult(body: ReadableStream<Uint8Array>): Promise<ActionResult> {
  try {
    for await (const result of readSseEvents(body, parseActionEvent)) {
      if (result) return result;
    }
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') throw error;
    if (error instanceof SyntaxError) throw new ContractError('Invalid action_result JSON', []);
    if (error instanceof Error && 'issues' in error && Array.isArray(error.issues)) {
      throw new ContractError('Invalid action_result event', error.issues);
    }
    throw new NetworkError('Action result stream interrupted', { cause: error });
  }
  throw new NetworkError('Action result stream ended without a result');
}
