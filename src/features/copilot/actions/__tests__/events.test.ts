import { ContractError, NetworkError } from '@/lib/errors';
import { readActionResult } from '@/features/copilot/actions/events';
import { id } from '@/test/action-fixtures';

const body = (...chunks: string[]) =>
  new ReadableStream<Uint8Array>({
    start(controller) {
      chunks.forEach((chunk) => controller.enqueue(new TextEncoder().encode(chunk)));
      controller.close();
    },
  });

const sse = (name: string, data: unknown) => `event: ${name}\ndata: ${JSON.stringify(data)}\n\n`;

test('skips keep-alive lines and unknown events, then parses action_result ignoring unknown fields', async () => {
  const result = await readActionResult(
    body(
      ': keep-alive\n\n',
      sse('future_event', { step: 1 }),
      sse('action_result', {
        id,
        status: 'succeeded',
        resources: ['watches'],
        message: 'Done',
        future_field: 'ignored',
      }),
    ),
  );
  expect(result).toMatchObject({
    id,
    status: 'succeeded',
    resources: ['watches'],
    message: 'Done',
  });
  expect(result).not.toHaveProperty('future_field');
});

test('throws NetworkError when the stream ends without an action_result event', async () => {
  await expect(readActionResult(body(': keep-alive\n\n'))).rejects.toBeInstanceOf(NetworkError);
});

test('throws ContractError when action_result has invalid JSON or fails schema validation', async () => {
  await expect(
    readActionResult(body('event: action_result\ndata: {not-json}\n\n')),
  ).rejects.toBeInstanceOf(ContractError);

  await expect(
    readActionResult(body(sse('action_result', { id, status: 'not_a_status' }))),
  ).rejects.toBeInstanceOf(ContractError);
});
