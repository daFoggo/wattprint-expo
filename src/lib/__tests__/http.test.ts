import { z } from 'zod';

import { ApiError, ContractError, NetworkError, errorCode } from '@/lib/errors';
import { createApiClient } from '@/lib/http';

const mockExpoFetch = jest.fn<Promise<FakeStreamResponse>, [string, RequestInit]>();
jest.mock('expo/fetch', () => ({
  fetch: (...args: [string, RequestInit]) => mockExpoFetch(...args),
}));

type FakeResponse = { ok: boolean; status: number; text: () => Promise<string>; headers?: Headers };
type FakeStreamResponse = FakeResponse & {
  body?: ReadableStream<Uint8Array> | null;
  arrayBuffer?: () => Promise<ArrayBuffer>;
  bytes?: () => Promise<Uint8Array<ArrayBuffer>>;
};

const reply = (status: number, body?: unknown): FakeResponse => ({
  ok: status >= 200 && status < 300,
  status,
  text: () => Promise.resolve(body === undefined ? '' : JSON.stringify(body)),
});

const fetchMock = jest.fn<Promise<FakeResponse>, [string, RequestInit]>();
const itemSchema = z.object({ id: z.number(), name: z.string() });

// A fetch that never answers and rejects when its signal aborts, like the real one.
const hangUntilAborted = (_url: string, init: RequestInit) =>
  new Promise<FakeResponse>((_resolve, reject) => {
    init.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
  });

beforeEach(() => {
  fetchMock.mockReset();
  mockExpoFetch.mockReset();
  (globalThis as unknown as { fetch: unknown }).fetch = fetchMock;
});
afterEach(() => jest.useRealTimers());

const authHeader = (call: number) =>
  (fetchMock.mock.calls[call][1].headers as Record<string, string>).Authorization;

describe('createApiClient.request', () => {
  const client = createApiClient({ baseUrl: 'https://api.test' });

  it('parses a successful response with the schema and drops unknown fields', async () => {
    fetchMock.mockResolvedValue(reply(200, { id: 1, name: 'a', extra: true }));
    await expect(client.request('/items/1', { schema: itemSchema })).resolves.toEqual({
      id: 1,
      name: 'a',
    });
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.test/items/1');
    expect(fetchMock.mock.calls[0][1].method).toBe('GET');
  });

  it('sends a JSON body with a content type', async () => {
    fetchMock.mockResolvedValue(reply(200, { id: 1, name: 'a' }));
    await client.request('/items', { schema: itemSchema, method: 'POST', body: { name: 'a' } });
    const init = fetchMock.mock.calls[0][1];
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{"name":"a"}');
    expect((init.headers as Record<string, string>)['Content-Type']).toBe('application/json');
  });

  it('classifies an error response as ApiError with the FastAPI detail', async () => {
    fetchMock.mockResolvedValue(reply(404, { detail: 'Item not found' }));
    const error = await client.request('/x', { schema: itemSchema }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 404,
      detail: 'Item not found',
      message: 'Item not found',
    });
  });

  it('keeps a 422 validation detail list', async () => {
    const detail = [{ loc: ['body', 'name'], msg: 'Field required', type: 'missing' }];
    fetchMock.mockResolvedValue(reply(422, { detail }));
    const error = await client.request('/x', { schema: itemSchema }).catch((e: unknown) => e);
    expect(error).toMatchObject({ status: 422, detail, message: 'Field required' });
  });

  it('keeps the 422 detail list and reads the validation_error code the backend now adds', async () => {
    const detail = [{ loc: ['body', 'name'], msg: 'Field required', type: 'missing' }];
    fetchMock.mockResolvedValue(reply(422, { detail, code: 'validation_error' }));
    const error = await client.request('/x', { schema: itemSchema }).catch((e: unknown) => e);
    expect(error).toMatchObject({ status: 422, detail, message: 'Field required' });
    expect(errorCode(error)).toBe('validation_error');
  });

  it('classifies a failed fetch as NetworkError', async () => {
    fetchMock.mockRejectedValue(new TypeError('Network request failed'));
    await expect(client.request('/x', { schema: itemSchema })).rejects.toBeInstanceOf(NetworkError);
  });

  it('throws ContractError when the body does not match the schema', async () => {
    fetchMock.mockResolvedValue(reply(200, { id: 'nope' }));
    const error = await client.request('/x', { schema: itemSchema }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ContractError);
    expect((error as ContractError).issues.length).toBeGreaterThan(0);
  });

  it('throws ContractError when a 200 body is not JSON', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, text: () => Promise.resolve('<html>') });
    await expect(client.request('/x', { schema: itemSchema })).rejects.toBeInstanceOf(
      ContractError,
    );
  });

  it('accepts an empty 204 with a void schema', async () => {
    fetchMock.mockResolvedValue(reply(204));
    await expect(
      client.request('/x', { schema: z.void(), method: 'DELETE' }),
    ).resolves.toBeUndefined();
  });

  it('rejects with the abort error, not NetworkError, when the caller aborts', async () => {
    fetchMock.mockImplementation(hangUntilAborted);
    const controller = new AbortController();
    const pending = client.request('/x', { schema: itemSchema, signal: controller.signal });
    controller.abort();
    const error = await pending.catch((e: unknown) => e);
    expect(error).not.toBeInstanceOf(NetworkError);
    expect((error as Error).name).toBe('AbortError');
  });

  it('rejects at once when the signal is already aborted', async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(
      client.request('/x', { schema: itemSchema, signal: controller.signal }),
    ).rejects.toMatchObject({ name: 'AbortError' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('turns a timeout into a retryable NetworkError', async () => {
    jest.useFakeTimers();
    fetchMock.mockImplementation(hangUntilAborted);
    const timed = createApiClient({ baseUrl: 'https://api.test', timeoutMs: 1000 });
    const pending = timed.request('/x', { schema: itemSchema }).catch((e: unknown) => e);
    await jest.advanceTimersByTimeAsync(1000);
    const error = await pending;
    expect(error).toBeInstanceOf(NetworkError);
    expect((error as Error).message).toMatch(/timed out/i);
  });
});

describe('createApiClient 401 refresh', () => {
  const make = (overrides: Partial<Parameters<typeof createApiClient>[0]> = {}) => {
    let token = 'old';
    const refreshAccessToken = jest.fn(async () => {
      token = 'new';
      return token;
    });
    const onSessionExpired = jest.fn();
    const client = createApiClient({
      baseUrl: 'https://api.test',
      getAccessToken: () => token,
      refreshAccessToken,
      onSessionExpired,
      ...overrides,
    });
    return { client, refreshAccessToken, onSessionExpired };
  };

  it('refreshes once on 401 and retries the request with the new token', async () => {
    const { client, refreshAccessToken, onSessionExpired } = make();
    fetchMock
      .mockResolvedValueOnce(reply(401, { detail: 'expired' }))
      .mockResolvedValueOnce(reply(200, { id: 1, name: 'a' }));
    await expect(client.request('/me', { schema: itemSchema })).resolves.toEqual({
      id: 1,
      name: 'a',
    });
    expect(refreshAccessToken).toHaveBeenCalledTimes(1);
    expect(authHeader(0)).toBe('Bearer old');
    expect(authHeader(1)).toBe('Bearer new');
    expect(onSessionExpired).not.toHaveBeenCalled();
  });

  it('single-flights the refresh across concurrent 401s', async () => {
    let release: (token: string) => void = () => {};
    const refreshAccessToken = jest.fn(
      () => new Promise<string | null>((resolve) => (release = resolve)),
    );
    const { client } = make({ refreshAccessToken });
    fetchMock.mockImplementation(async (_url, init) =>
      (init.headers as Record<string, string>).Authorization === 'Bearer old'
        ? reply(401, { detail: 'expired' })
        : reply(200, { id: 1, name: 'a' }),
    );
    const all = Promise.all([
      client.request('/a', { schema: itemSchema }),
      client.request('/b', { schema: itemSchema }),
      client.request('/c', { schema: itemSchema }),
    ]);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(refreshAccessToken).toHaveBeenCalledTimes(1);
    release('fresh');
    await all;
    expect(refreshAccessToken).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(6);
  });

  it('starts a new refresh after the previous one settled', async () => {
    const { client, refreshAccessToken } = make();
    fetchMock
      .mockResolvedValueOnce(reply(401, {}))
      .mockResolvedValueOnce(reply(200, { id: 1, name: 'a' }))
      .mockResolvedValueOnce(reply(401, {}))
      .mockResolvedValueOnce(reply(200, { id: 1, name: 'a' }));
    await client.request('/a', { schema: itemSchema });
    await client.request('/b', { schema: itemSchema });
    expect(refreshAccessToken).toHaveBeenCalledTimes(2);
  });

  it('retries only once: a second 401 expires the session and throws ApiError', async () => {
    const { client, refreshAccessToken, onSessionExpired } = make();
    fetchMock.mockResolvedValue(reply(401, { detail: 'nope' }));
    await expect(client.request('/me', { schema: itemSchema })).rejects.toMatchObject({
      status: 401,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(refreshAccessToken).toHaveBeenCalledTimes(1);
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
  });

  it('expires the session when the refresh returns no token', async () => {
    const { client, onSessionExpired } = make({ refreshAccessToken: jest.fn(async () => null) });
    fetchMock.mockResolvedValue(reply(401, { detail: 'expired' }));
    await expect(client.request('/me', { schema: itemSchema })).rejects.toMatchObject({
      status: 401,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
  });

  it('keeps the session when the refresh itself fails (offline, timeout)', async () => {
    const { client, onSessionExpired } = make({
      refreshAccessToken: jest.fn(async () => {
        throw new NetworkError('offline');
      }),
    });
    fetchMock.mockResolvedValue(reply(401, { detail: 'expired' }));
    await expect(client.request('/me', { schema: itemSchema })).rejects.toMatchObject({
      status: 401,
    });
    expect(onSessionExpired).not.toHaveBeenCalled();
  });

  it('does not try to refresh without a refresh function', async () => {
    const onSessionExpired = jest.fn();
    const client = createApiClient({
      baseUrl: 'https://api.test',
      getAccessToken: () => 'old',
      onSessionExpired,
    });
    fetchMock.mockResolvedValue(reply(401, { detail: 'x' }));
    await expect(client.request('/me', { schema: itemSchema })).rejects.toMatchObject({
      status: 401,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
  });

  it('auth:false sends no token and never refreshes or expires on 401', async () => {
    const { client, refreshAccessToken, onSessionExpired } = make();
    fetchMock.mockResolvedValue(reply(401, { detail: 'bad credentials' }));
    await expect(
      client.request('/login', { schema: itemSchema, method: 'POST', auth: false }),
    ).rejects.toMatchObject({ status: 401 });
    expect(authHeader(0)).toBeUndefined();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(refreshAccessToken).not.toHaveBeenCalled();
    expect(onSessionExpired).not.toHaveBeenCalled();
  });

  it('does not refresh when the request was sent without a token', async () => {
    const { client, refreshAccessToken, onSessionExpired } = make({ getAccessToken: () => null });
    fetchMock.mockResolvedValue(reply(401, { detail: 'x' }));
    await expect(client.request('/me', { schema: itemSchema })).rejects.toMatchObject({
      status: 401,
    });
    expect(refreshAccessToken).not.toHaveBeenCalled();
    expect(onSessionExpired).not.toHaveBeenCalled();
  });

  it('a 401 from a refresh made through the client settles without deadlock', async () => {
    let client!: ReturnType<typeof createApiClient>;
    const onSessionExpired = jest.fn();
    client = createApiClient({
      baseUrl: 'https://api.test',
      getAccessToken: () => 'old',
      refreshAccessToken: () =>
        client
          .request('/refresh', { schema: z.object({ token: z.string() }), auth: false })
          .then((r) => r.token),
      onSessionExpired,
    });
    fetchMock.mockResolvedValue(reply(401, { detail: 'expired' }));
    await expect(client.request('/me', { schema: itemSchema })).rejects.toMatchObject({
      status: 401,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
  });

  it('a late 401 after another request refreshed reuses the new token without refreshing', async () => {
    const { client, refreshAccessToken } = make();
    let lateResolve: (r: FakeResponse) => void = () => {};
    let first = true;
    fetchMock.mockImplementation((_url, init) => {
      const header = (init.headers as Record<string, string>).Authorization;
      if (header === 'Bearer new') return Promise.resolve(reply(200, { id: 1, name: 'a' }));
      if (first) {
        first = false;
        return Promise.resolve(reply(401, {}));
      }
      return new Promise((resolve) => (lateResolve = resolve));
    });
    const a = client.request('/a', { schema: itemSchema });
    const b = client.request('/b', { schema: itemSchema });
    await a;
    expect(refreshAccessToken).toHaveBeenCalledTimes(1);
    lateResolve(reply(401, {}));
    await expect(b).resolves.toEqual({ id: 1, name: 'a' });
    expect(refreshAccessToken).toHaveBeenCalledTimes(1);
  });

  it('expires the session once for concurrent requests when the refresh fails', async () => {
    const { client, onSessionExpired } = make({ refreshAccessToken: jest.fn(async () => null) });
    fetchMock.mockResolvedValue(reply(401, {}));
    await Promise.allSettled([
      client.request('/a', { schema: itemSchema }),
      client.request('/b', { schema: itemSchema }),
      client.request('/c', { schema: itemSchema }),
    ]);
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
  });

  it('keeps only well-formed validation details', async () => {
    fetchMock.mockResolvedValue(reply(422, { detail: [null, {}, { msg: 'ok' }] }));
    const e1 = await createApiClient({ baseUrl: 'https://api.test' })
      .request('/x', { schema: itemSchema })
      .catch((e: unknown) => e);
    expect(e1).toMatchObject({ detail: [{ msg: 'ok' }], message: 'ok' });
    fetchMock.mockResolvedValue(reply(422, { detail: [null] }));
    const e2 = await createApiClient({ baseUrl: 'https://api.test' })
      .request('/x', { schema: itemSchema })
      .catch((e: unknown) => e);
    expect(e2).toMatchObject({ status: 422, detail: undefined, message: 'HTTP 422' });
    fetchMock.mockResolvedValue(reply(422, { detail: [{}] }));
    const e3 = await createApiClient({ baseUrl: 'https://api.test' })
      .request('/x', { schema: itemSchema })
      .catch((e: unknown) => e);
    expect(e3).toMatchObject({ message: 'HTTP 422' });
  });
});

describe('createApiClient onRequest', () => {
  it('reports path, status and duration of each attempt', async () => {
    const onRequest = jest.fn();
    fetchMock.mockResolvedValue(reply(200, { id: 1, name: 'a' }));
    await createApiClient({ baseUrl: 'https://api.test', onRequest }).request('/items/1?x=1', {
      schema: itemSchema,
    });
    expect(onRequest).toHaveBeenCalledTimes(1);
    expect(onRequest).toHaveBeenCalledWith({
      method: 'GET',
      path: '/items/1?x=1',
      status: 200,
      ms: expect.any(Number),
    });
  });

  it('reports error statuses, and status 0 when there was no response', async () => {
    const onRequest = jest.fn();
    const client = createApiClient({ baseUrl: 'https://api.test', onRequest });
    fetchMock.mockResolvedValueOnce(reply(500, {}));
    await client.request('/a', { schema: itemSchema }).catch(() => undefined);
    fetchMock.mockRejectedValueOnce(new TypeError('Network request failed'));
    await client.request('/b', { schema: itemSchema }).catch(() => undefined);
    expect(onRequest.mock.calls.map(([info]) => [info.path, info.status])).toEqual([
      ['/a', 500],
      ['/b', 0],
    ]);
  });

  it('reports both attempts when a 401 is refreshed and retried', async () => {
    const onRequest = jest.fn();
    const client = createApiClient({
      baseUrl: 'https://api.test',
      onRequest,
      getAccessToken: () => 'old',
      refreshAccessToken: async () => 'new',
    });
    fetchMock
      .mockResolvedValueOnce(reply(401, {}))
      .mockResolvedValueOnce(reply(200, { id: 1, name: 'a' }));
    await client.request('/a', { schema: itemSchema });
    expect(onRequest.mock.calls.map(([info]) => info.status)).toEqual([401, 200]);
  });

  it('never breaks the request when the hook throws', async () => {
    const onRequest = jest.fn(() => {
      throw new Error('log failed');
    });
    fetchMock.mockResolvedValue(reply(200, { id: 1, name: 'a' }));
    await expect(
      createApiClient({ baseUrl: 'https://api.test', onRequest }).request('/a', {
        schema: itemSchema,
      }),
    ).resolves.toEqual({ id: 1, name: 'a' });
  });

  it('hands the headers of the successful response to onResponse', async () => {
    const onResponse = jest.fn<void, [Headers]>();
    fetchMock.mockResolvedValue({
      ...reply(200, { id: 1, name: 'a' }),
      headers: new Headers({ 'X-Missing-Services': 'copilot' }),
    } as FakeResponse);
    const client = createApiClient({ baseUrl: 'https://api.test' });
    await client.request('/a', { schema: itemSchema, onResponse });
    expect(onResponse.mock.calls[0][0].get('X-Missing-Services')).toBe('copilot');
  });

  it('does not call onResponse for an error response', async () => {
    const onResponse = jest.fn();
    const client = createApiClient({ baseUrl: 'https://api.test' });
    fetchMock.mockResolvedValue(reply(500, { detail: 'x' }));
    await client.request('/a', { schema: itemSchema, onResponse }).catch(() => undefined);
    expect(onResponse).not.toHaveBeenCalled();
  });
});

describe('createApiClient raw-body requests', () => {
  const transcriptSchema = z.object({ text: z.string() });

  it('sends raw audio bytes with the caller Content-Type and parses the JSON response', async () => {
    const bytes = new Uint8Array([0x52, 0x49, 0x46, 0x46]);
    fetchMock.mockResolvedValue(reply(200, { text: 'xin chào' }));
    const client = createApiClient({
      baseUrl: 'https://api.test',
      getAccessToken: () => 'tok',
    });

    await expect(
      client.request('/copilot/voice/transcribe?lang=vi', {
        method: 'POST',
        rawBody: bytes,
        headers: { 'Content-Type': 'audio/mp4' },
        schema: transcriptSchema,
      }),
    ).resolves.toEqual({ text: 'xin chào' });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.test/copilot/voice/transcribe?lang=vi');
    expect(init.method).toBe('POST');
    expect(init.body).toBe(bytes);
    expect(init.headers).toMatchObject({
      Accept: 'application/json',
      'Content-Type': 'audio/mp4',
      Authorization: 'Bearer tok',
    });
  });

  it('refreshes once on 401 and retries the raw-body upload with the new token', async () => {
    let token = 'old';
    const bytes = new Uint8Array([1, 2, 3]);
    const refreshAccessToken = jest.fn(async () => {
      token = 'new';
      return token;
    });
    const client = createApiClient({
      baseUrl: 'https://api.test',
      getAccessToken: () => token,
      refreshAccessToken,
    });
    fetchMock
      .mockResolvedValueOnce(reply(401, { detail: 'expired' }))
      .mockResolvedValueOnce(reply(200, { text: 'ok' }));

    await expect(
      client.request('/copilot/voice/transcribe', {
        method: 'POST',
        rawBody: bytes,
        headers: { 'Content-Type': 'audio/wav' },
        schema: transcriptSchema,
      }),
    ).resolves.toEqual({ text: 'ok' });

    expect(refreshAccessToken).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[1][1].body).toBe(bytes);
    expect(authHeader(0)).toBe('Bearer old');
    expect(authHeader(1)).toBe('Bearer new');
  });

  it('rejects with AbortError when a raw-body upload is aborted', async () => {
    fetchMock.mockImplementation(hangUntilAborted);
    const controller = new AbortController();
    const client = createApiClient({ baseUrl: 'https://api.test' });
    const pending = client.request('/copilot/voice/transcribe', {
      method: 'POST',
      rawBody: new Uint8Array([1, 2]),
      headers: { 'Content-Type': 'audio/mp4' },
      schema: transcriptSchema,
      signal: controller.signal,
    });
    controller.abort();
    const error = await pending.catch((e: unknown) => e);
    expect(error).not.toBeInstanceOf(NetworkError);
    expect((error as Error).name).toBe('AbortError');
  });
});

describe('createApiClient.stream', () => {
  const streamAuthHeader = (call: number) =>
    (mockExpoFetch.mock.calls[call][1].headers as Record<string, string>).Authorization;

  const streamReply = (
    status: number,
    overrides: Partial<FakeStreamResponse> = {},
  ): FakeStreamResponse => ({
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers(),
    text: jest.fn(() => Promise.resolve('')),
    body: null,
    ...overrides,
  });

  it('streams an SSE chat POST through expo/fetch without reading the body eagerly', async () => {
    const body = new ReadableStream<Uint8Array>({
      start(c) {
        c.enqueue(new TextEncoder().encode('event: token\ndata: {"text":"hi"}\n\n'));
        c.close();
      },
    });
    const headers = new Headers({ 'Content-Type': 'text/event-stream' });
    const textSpy = jest.fn(() => Promise.resolve(''));
    const fake = streamReply(200, { body, headers, text: textSpy });
    mockExpoFetch.mockResolvedValue(fake);
    const onResponse = jest.fn();
    const onRequest = jest.fn();

    const client = createApiClient({
      baseUrl: 'https://api.test',
      getAccessToken: () => 'tok',
      onRequest,
    });

    const response = await client.stream('/copilot/chat', {
      method: 'POST',
      body: { message: 'hello' },
      headers: { Accept: 'text/event-stream' },
      onResponse,
    });

    expect(response).toBe(fake);
    expect(textSpy).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(mockExpoFetch).toHaveBeenCalledTimes(1);
    const [url, init] = mockExpoFetch.mock.calls[0];
    expect(url).toBe('https://api.test/copilot/chat');
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{"message":"hello"}');
    expect(init.headers).toEqual({
      Accept: 'text/event-stream',
      'Content-Type': 'application/json',
      Authorization: 'Bearer tok',
    });
    expect(onResponse).toHaveBeenCalledWith(headers);
    expect(onRequest).toHaveBeenCalledWith({
      method: 'POST',
      path: '/copilot/chat',
      status: 200,
      ms: expect.any(Number),
    });
  });

  it('returns an MP3 binary response from a POST through expo/fetch', async () => {
    const mp3 = new Uint8Array([0x49, 0x44, 0x33, 0x04]);
    const headers = new Headers({ 'Content-Type': 'audio/mpeg' });
    const fake = streamReply(200, {
      headers,
      bytes: () => Promise.resolve(mp3),
      arrayBuffer: () => Promise.resolve(mp3.buffer),
    });
    mockExpoFetch.mockResolvedValue(fake);
    const client = createApiClient({ baseUrl: 'https://api.test', getAccessToken: () => 'tok' });

    const response = await client.stream('/copilot/voice/speak', {
      method: 'POST',
      body: { text: 'Xin chào', lang: 'vi' },
      headers: { Accept: 'audio/mpeg' },
    });

    expect(await response.bytes()).toEqual(mp3);
    expect(mockExpoFetch.mock.calls[0][1].headers).toEqual({
      Accept: 'audio/mpeg',
      'Content-Type': 'application/json',
      Authorization: 'Bearer tok',
    });
  });

  it('supports rawBody on stream without overwriting Content-Type', async () => {
    const bytes = new Uint8Array([9, 8, 7]);
    const fake = streamReply(200);
    mockExpoFetch.mockResolvedValue(fake);
    const client = createApiClient({ baseUrl: 'https://api.test' });

    await client.stream('/upload', {
      method: 'POST',
      rawBody: bytes,
      headers: { 'Content-Type': 'audio/mp4' },
    });

    const [, init] = mockExpoFetch.mock.calls[0];
    expect(init.body).toBe(bytes);
    expect(init.headers).toEqual({ 'Content-Type': 'audio/mp4' });
  });

  it('applies no total timeout to streams even past timeoutMs', async () => {
    jest.useFakeTimers();
    let resolveFetch!: (res: FakeStreamResponse) => void;
    mockExpoFetch.mockImplementation(
      () => new Promise<FakeStreamResponse>((resolve) => (resolveFetch = resolve)),
    );
    const client = createApiClient({ baseUrl: 'https://api.test', timeoutMs: 500 });
    const pending = client.stream('/copilot/chat', { method: 'POST', body: { message: 'long' } });

    await jest.advanceTimersByTimeAsync(60_000);
    expect(mockExpoFetch.mock.calls[0][1].signal).toBeUndefined();

    const fake = streamReply(200);
    resolveFetch(fake);
    await expect(pending).resolves.toBe(fake);
  });

  it('refreshes once on 401 and retries the stream with the new token', async () => {
    let token = 'old';
    const refreshAccessToken = jest.fn(async () => {
      token = 'new';
      return token;
    });
    const onSessionExpired = jest.fn();
    const onRequest = jest.fn();
    const client = createApiClient({
      baseUrl: 'https://api.test',
      getAccessToken: () => token,
      refreshAccessToken,
      onSessionExpired,
      onRequest,
    });
    const ok = streamReply(200);
    mockExpoFetch
      .mockResolvedValueOnce(
        streamReply(401, { text: () => Promise.resolve(JSON.stringify({ detail: 'expired' })) }),
      )
      .mockResolvedValueOnce(ok);

    await expect(
      client.stream('/copilot/chat', { method: 'POST', body: { message: 'hi' } }),
    ).resolves.toBe(ok);

    expect(refreshAccessToken).toHaveBeenCalledTimes(1);
    expect(streamAuthHeader(0)).toBe('Bearer old');
    expect(streamAuthHeader(1)).toBe('Bearer new');
    expect(onSessionExpired).not.toHaveBeenCalled();
    expect(onRequest.mock.calls.map(([info]) => info.status)).toEqual([401, 200]);
  });

  it('expires the session and throws ApiError when a retried stream still gets 401', async () => {
    let token = 'old';
    const onSessionExpired = jest.fn();
    const client = createApiClient({
      baseUrl: 'https://api.test',
      getAccessToken: () => token,
      refreshAccessToken: async () => {
        token = 'new';
        return token;
      },
      onSessionExpired,
    });
    mockExpoFetch.mockResolvedValue(
      streamReply(401, {
        text: () => Promise.resolve(JSON.stringify({ detail: 'nope', code: 'token_invalid' })),
      }),
    );

    const error = await client
      .stream('/copilot/chat', { method: 'POST', body: { message: 'hi' } })
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 401, detail: 'nope' });
    expect(errorCode(error)).toBe('token_invalid');
    expect(mockExpoFetch).toHaveBeenCalledTimes(2);
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
  });

  it('single-flights 401 refresh across concurrent request and stream calls', async () => {
    let token = 'old';
    let release!: (t: string) => void;
    const refreshAccessToken = jest.fn(
      () =>
        new Promise<string | null>((resolve) => {
          release = (t) => {
            token = t;
            resolve(t);
          };
        }),
    );
    const client = createApiClient({
      baseUrl: 'https://api.test',
      getAccessToken: () => token,
      refreshAccessToken,
    });
    fetchMock.mockImplementation(async (_url, init) =>
      (init.headers as Record<string, string>).Authorization === 'Bearer old'
        ? reply(401, { detail: 'expired' })
        : reply(200, { id: 1, name: 'a' }),
    );
    const ok = streamReply(200);
    mockExpoFetch.mockImplementation(async (_url, init) =>
      (init.headers as Record<string, string>).Authorization === 'Bearer old'
        ? streamReply(401, { text: () => Promise.resolve(JSON.stringify({ detail: 'expired' })) })
        : ok,
    );

    const all = Promise.all([
      client.request('/a', { schema: itemSchema }),
      client.stream('/copilot/chat', { method: 'POST', body: { message: 'hi' } }),
    ]);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(refreshAccessToken).toHaveBeenCalledTimes(1);
    release('fresh');
    await expect(all).resolves.toEqual([{ id: 1, name: 'a' }, ok]);
    expect(refreshAccessToken).toHaveBeenCalledTimes(1);
  });

  it('auth:false sends no token and never refreshes on 401', async () => {
    const refreshAccessToken = jest.fn(async () => 'new');
    const onSessionExpired = jest.fn();
    const client = createApiClient({
      baseUrl: 'https://api.test',
      getAccessToken: () => 'old',
      refreshAccessToken,
      onSessionExpired,
    });
    mockExpoFetch.mockResolvedValue(
      streamReply(401, { text: () => Promise.resolve(JSON.stringify({ detail: 'denied' })) }),
    );

    await expect(client.stream('/public-stream', { auth: false })).rejects.toMatchObject({
      status: 401,
      detail: 'denied',
    });
    expect(streamAuthHeader(0)).toBeUndefined();
    expect(refreshAccessToken).not.toHaveBeenCalled();
    expect(onSessionExpired).not.toHaveBeenCalled();
  });

  it('throws ApiError with FastAPI detail and code on non-2xx responses without calling onResponse', async () => {
    const onResponse = jest.fn();
    mockExpoFetch.mockResolvedValue(
      streamReply(403, {
        text: () =>
          Promise.resolve(JSON.stringify({ detail: 'Consent needed', code: 'consent_required' })),
      }),
    );
    const client = createApiClient({ baseUrl: 'https://api.test' });

    const error = await client
      .stream('/copilot/chat', { method: 'POST', body: { message: 'hi' }, onResponse })
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 403, detail: 'Consent needed' });
    expect(errorCode(error)).toBe('consent_required');
    expect(onResponse).not.toHaveBeenCalled();
  });

  it('classifies a failed expo/fetch as NetworkError', async () => {
    mockExpoFetch.mockRejectedValue(new Error('fetch failed: offline'));
    const client = createApiClient({ baseUrl: 'https://api.test' });
    await expect(client.stream('/copilot/chat')).rejects.toBeInstanceOf(NetworkError);
  });

  it('rejects at once with AbortError when the signal is already aborted', async () => {
    const controller = new AbortController();
    controller.abort();
    const client = createApiClient({ baseUrl: 'https://api.test' });
    await expect(
      client.stream('/copilot/chat', { signal: controller.signal }),
    ).rejects.toMatchObject({ name: 'AbortError' });
    expect(mockExpoFetch).not.toHaveBeenCalled();
  });

  it('rejects with AbortError, not NetworkError, when expo/fetch aborts with a FetchError', async () => {
    mockExpoFetch.mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener('abort', () =>
            reject(new Error('fetch failed: The operation was aborted.')),
          );
        }),
    );
    const controller = new AbortController();
    const client = createApiClient({ baseUrl: 'https://api.test' });
    const pending = client.stream('/copilot/chat', { signal: controller.signal });
    controller.abort();
    const error = await pending.catch((e: unknown) => e);
    expect(error).not.toBeInstanceOf(NetworkError);
    expect((error as Error).name).toBe('AbortError');
  });
});

describe('per-call timeout', () => {
  it('lets one slow call outlast the client timeout', async () => {
    jest.useFakeTimers();
    jest.spyOn(globalThis, 'fetch').mockImplementation(
      (_url, init) =>
        new Promise((resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
          setTimeout(() => resolve(new Response(null, { status: 204 })), 60_000);
        }),
    );
    const client = createApiClient({ baseUrl: 'https://api.test', timeoutMs: 15_000 });

    const pending = client.request('/slow', { schema: z.void(), timeoutMs: 90_000 });
    await jest.advanceTimersByTimeAsync(60_000);

    await expect(pending).resolves.toBeUndefined();
    jest.useRealTimers();
  });
});
