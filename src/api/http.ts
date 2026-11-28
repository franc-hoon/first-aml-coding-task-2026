const DEFAULT_TIMEOUT_MS = 10_000;

export type ApiErrorKind = 'network' | 'timeout' | 'http' | 'parse';

export class ApiError extends Error {
  kind: ApiErrorKind;
  status?: number;
  body?: unknown;

  constructor(kind: ApiErrorKind, message: string, status?: number, body?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
    this.body = body;
  }
}

export interface RequestOptions {
  method?: string;
  body?: object;
  signal?: AbortSignal;
  timeoutMs?: number;
}

function genericHttpMessage(status: number): string {
  if (status >= 500) return 'Something went wrong.';
  return 'The server rejected the request.';
}

function normaliseHttpError(status: number, contentType: string, text: string): {
  message: string;
  body: unknown;
} {
  let parsed: unknown;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }
  }

  if (contentType.includes('application/problem+json')) {
    if (typeof parsed === 'object' && parsed !== null) {
      const problem = parsed as {
        title?: unknown;
        errors?: unknown;
      };
      if (typeof problem.errors === 'object' && problem.errors !== null) {
        const messages = Object.values(problem.errors)
          .flatMap((value) =>
            Array.isArray(value)
              ? value.filter((item): item is string => typeof item === 'string')
              : typeof value === 'string'
                ? [value]
                : [],
          )
          .map((message) => message.trim())
          .filter(Boolean);
        if (messages.length) return { message: messages.join('; '), body: parsed };
      }
      if (typeof problem.title === 'string' && problem.title.trim()) {
        return { message: problem.title.trim(), body: parsed };
      }
    }
  }

  if (contentType.includes('text/plain') && text.trim()) {
    return { message: text.trim(), body: text };
  }

  return { message: genericHttpMessage(status), body: parsed ?? text };
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T | undefined> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  const signals = options.signal ? [options.signal, timeoutSignal] : [timeoutSignal];
  const signal = AbortSignal.any(signals);
  const headers = new Headers();
  let body: string | undefined;

  if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json');
    body = JSON.stringify(options.body);
  }

  let response: Response;
  try {
    response = await fetch(path, {
      method: options.method,
      headers,
      body,
      signal,
    });
  } catch (error) {
    if (timeoutSignal.aborted && !options.signal?.aborted) {
      throw new ApiError(
        'timeout',
        'The server took too long to respond.',
        undefined,
        undefined,
      );
    }
    if (options.signal?.aborted) {
      throw new ApiError(
        'network',
        "Can't reach the server. Is the API running?",
        undefined,
        undefined,
      );
    }
    if (error instanceof TypeError) {
      throw new ApiError(
        'network',
        "Can't reach the server. Is the API running?",
        undefined,
        undefined,
      );
    }
    throw new ApiError(
      'network',
      "Can't reach the server. Is the API running?",
      undefined,
      undefined,
    );
  }

  const text = await response.text();
  if (!response.ok) {
    const normalised = normaliseHttpError(
      response.status,
      response.headers.get('content-type') ?? '',
      text,
    );
    throw new ApiError('http', normalised.message, response.status, normalised.body);
  }

  if (!text.trim()) return undefined;
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new ApiError(
      'parse',
      'The server returned invalid data.',
      response.status,
      text,
    );
  }
}
