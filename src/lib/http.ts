import { fetch as expoFetch, type FetchRequestInit } from 'expo/fetch';
import type { z } from 'zod';

import { ApiError, ContractError, NetworkError, type ApiErrorDetail } from './errors';

export type ApiClientOptions = {
  baseUrl: string;
  getAccessToken?: () => string | null | Promise<string | null>;
  // Returns a new access token, or null when the session cannot be refreshed.
  // Must call the client with `auth: false` (a 401 there must not trigger another refresh).
  refreshAccessToken?: () => Promise<string | null>;
  onSessionExpired?: (rejectedToken?: string) => void;
  timeoutMs?: number;
  // Called once per HTTP attempt (a retry after a refresh is a second call), `status` 0 when no
  // response arrived. An exception from the hook is swallowed.
  // The hook sees the path including its query string: never put tokens or secrets in URLs.
  onRequest?: (info: RequestLog) => void;
};

export type RequestLog = { method: string; path: string; status: number; ms: number };

// A stream body can be sent only once, and a 401 resends the body.
export type RawBody = Exclude<NonNullable<FetchRequestInit['body']>, ReadableStream>;

type RequestBody = { body?: unknown; rawBody?: never } | { body?: never; rawBody: RawBody };

type BaseRequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  signal?: AbortSignal;
  headers?: Record<string, string>;
  // Default true. false: no Authorization header, no refresh, no onSessionExpired (login, refresh).
  auth?: boolean;
  // Gets the headers of the final successful response (an error response throws instead).
  onResponse?: (headers: Headers) => void;
  // Overrides the client timeout for a slow call (an upload). `stream` has no total timeout.
  timeoutMs?: number;
} & RequestBody;

export type RequestOptions<S extends z.ZodType> = BaseRequestOptions & {
  schema: S;
};

export type StreamOptions = BaseRequestOptions;

export type StreamResponse = Awaited<ReturnType<typeof expoFetch>>;

const DEFAULT_TIMEOUT_MS = 15_000;

function abortError(): Error {
  return new DOMException('The operation was aborted.', 'AbortError');
}

function asAbortError(error: unknown): Error {
  return error instanceof Error && error.name === 'AbortError' ? error : abortError();
}

function parseJson(text: string): { ok: true; value: unknown } | { ok: false } {
  if (text === '') return { ok: true, value: undefined };
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false };
  }
}

function errorDetail(body: unknown): ApiErrorDetail {
  if (typeof body !== 'object' || body === null || !('detail' in body)) return undefined;
  const { detail } = body;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    const items = detail.filter(
      (d): d is { msg: string } =>
        typeof d === 'object' && d !== null && typeof (d as { msg?: unknown }).msg === 'string',
    );
    return items.length > 0 ? items : undefined;
  }
  return undefined;
}

function buildInit(
  opts: BaseRequestOptions,
  token: string | null,
  defaultHeaders?: Record<string, string>,
): { method: string; headers: Record<string, string>; body: RawBody | undefined } {
  const headers: Record<string, string> = { ...defaultHeaders, ...opts.headers };
  let body: RawBody | undefined;
  if (opts.rawBody !== undefined) {
    body = opts.rawBody;
  } else if (opts.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(opts.body);
  }
  if (token) headers.Authorization = `Bearer ${token}`;
  return { method: opts.method ?? 'GET', headers, body };
}

export function createApiClient(options: ApiClientOptions) {
  const { baseUrl, getAccessToken, refreshAccessToken, onSessionExpired, onRequest } = options;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  let refreshing: Promise<string | null> | null = null;

  // Concurrent 401s share one refresh; the slot is freed once it settles. A refresh that yields
  // no token expires the session, once per settled refresh.
  function refreshOnce(): Promise<string | null> {
    refreshing ??= (async () => {
      let rejected = true;
      const token = refreshAccessToken
        ? await refreshAccessToken().catch((error: unknown) => {
            // A refresh that could not be completed (offline, timeout) proves nothing about the
            // session: keep it. Only "no token" or an explicit 401 means the session is over.
            rejected = error instanceof ApiError && error.status === 401;
            return null;
          })
        : null;
      if (!token && rejected) onSessionExpired?.();
      return token;
    })().finally(() => {
      refreshing = null;
    });
    return refreshing;
  }

  async function withAuthRetry<T extends { status: number }>(
    auth: boolean,
    attempt: (token: string | null) => Promise<T>,
    discard?: (res: T) => void,
  ): Promise<T> {
    const sentToken = auth ? ((await getAccessToken?.()) ?? null) : null;
    let result = await attempt(sentToken);

    if (result.status === 401 && sentToken) {
      // Another request may already have refreshed while this one was in flight.
      const current = (await getAccessToken?.()) ?? null;
      const token = current && current !== sentToken ? current : await refreshOnce();
      if (token) {
        discard?.(result);
        result = await attempt(token);
        if (result.status === 401) onSessionExpired?.(token);
      }
    }

    return result;
  }

  async function send(
    path: string,
    opts: RequestOptions<z.ZodType>,
    token: string | null,
  ): Promise<{ status: number; ok: boolean; text: string; headers: Headers }> {
    const { signal } = opts;
    if (signal?.aborted) throw abortError();

    const controller = new AbortController();
    let timedOut = false;
    const onAbort = () => controller.abort();
    signal?.addEventListener('abort', onAbort);
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, opts.timeoutMs ?? timeoutMs);

    const { method, headers, body } = buildInit(opts, token, { Accept: 'application/json' });
    const startedAt = Date.now();
    let status = 0;

    try {
      const response = await fetch(`${baseUrl}${path}`, {
        method,
        headers,
        body,
        signal: controller.signal,
      });
      status = response.status;
      return { status, ok: response.ok, text: await response.text(), headers: response.headers };
    } catch (error) {
      if (timedOut) throw new NetworkError('Request timed out', { cause: error });
      if (signal?.aborted) throw error;
      throw new NetworkError('Network request failed', { cause: error });
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
      try {
        onRequest?.({ method, path, status, ms: Date.now() - startedAt });
      } catch {
        // Instrumentation must never break a request.
      }
    }
  }

  async function sendStream(
    path: string,
    opts: StreamOptions,
    token: string | null,
  ): Promise<StreamResponse> {
    const { signal } = opts;
    if (signal?.aborted) throw abortError();

    const { method, headers, body } = buildInit(opts, token);
    const startedAt = Date.now();
    let status = 0;

    try {
      const response = await expoFetch(`${baseUrl}${path}`, {
        method,
        headers,
        body,
        signal,
      });
      status = response.status;
      return response;
    } catch (error) {
      if (signal?.aborted) throw asAbortError(error);
      throw new NetworkError('Network request failed', { cause: error });
    } finally {
      try {
        onRequest?.({ method, path, status, ms: Date.now() - startedAt });
      } catch {
        // Instrumentation must never break a request.
      }
    }
  }

  async function request<S extends z.ZodType>(
    path: string,
    opts: RequestOptions<S>,
  ): Promise<z.output<S>> {
    const result = await withAuthRetry(opts.auth !== false, (token) => send(path, opts, token));

    const json = parseJson(result.text);
    if (!result.ok) {
      const body = json.ok ? json.value : result.text;
      throw new ApiError(result.status, errorDetail(body), body);
    }
    if (!json.ok) throw new ContractError('Response is not valid JSON', []);
    opts.onResponse?.(result.headers);

    const parsed = opts.schema.safeParse(json.value);
    if (!parsed.success) {
      throw new ContractError(`Response does not match the schema (${path})`, parsed.error.issues);
    }
    return parsed.data;
  }

  async function stream(path: string, opts: StreamOptions = {}): Promise<StreamResponse> {
    const response = await withAuthRetry(
      opts.auth !== false,
      (token) => sendStream(path, opts, token),
      (stale) => {
        void stale.body?.cancel?.().catch(() => undefined);
      },
    );

    if (!response.ok) {
      let text = '';
      try {
        text = await response.text();
      } catch (error) {
        if (opts.signal?.aborted) throw asAbortError(error);
        throw new NetworkError('Network request failed', { cause: error });
      }
      const json = parseJson(text);
      const body = json.ok ? json.value : text;
      throw new ApiError(response.status, errorDetail(body), body);
    }

    opts.onResponse?.(response.headers);
    return response;
  }

  return { request, stream };
}

export type ApiClient = ReturnType<typeof createApiClient>;
