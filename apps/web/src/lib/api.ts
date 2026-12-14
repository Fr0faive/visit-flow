import type {
  ApiErrorResponse,
  ApiFieldError,
  ApiSuccessResponse,
} from "@visit-flow/shared";

export class ApiRequestError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly errors?: ApiFieldError[];

  constructor(
    message: string,
    status: number,
    errors?: ApiFieldError[],
    code?: string,
  ) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.errors = errors;
    this.code = code;
  }
}

let unauthorizedHandler: (() => void) | null = null;
let refreshPromise: Promise<boolean> | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

async function tryRefreshSession(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = fetch("/api/auth/refresh", {
      method: "POST",
      credentials: "include",
    })
      .then((res) => res.ok)
      .catch(() => false)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export async function apiFetchEnvelope<T>(
  path: string,
  options: RequestInit & {
    skipUnauthorizedRedirect?: boolean;
    _retried?: boolean;
  } = {},
): Promise<ApiSuccessResponse<T>> {
  const { skipUnauthorizedRedirect, _retried, headers, body, ...rest } =
    options;

  const response = await fetch(path, {
    credentials: "include",
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    body,
    ...rest,
  });

  if (
    response.status === 401 &&
    !_retried &&
    path !== "/api/auth/login" &&
    path !== "/api/auth/refresh"
  ) {
    const refreshed = await tryRefreshSession();
    if (refreshed) {
      return apiFetchEnvelope<T>(path, { ...options, _retried: true });
    }
  }

  const text = await response.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    if (response.status === 401 && !skipUnauthorizedRedirect) {
      unauthorizedHandler?.();
    }

    const errBody = (parsed ?? {}) as Partial<ApiErrorResponse>;
    throw new ApiRequestError(
      errBody.message ?? `Permintaan gagal (${response.status})`,
      response.status,
      errBody.error?.fields,
      errBody.error?.code,
    );
  }

  return parsed as ApiSuccessResponse<T>;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & {
    skipUnauthorizedRedirect?: boolean;
    _retried?: boolean;
  } = {},
): Promise<T> {
  const envelope = await apiFetchEnvelope<T>(path, options);
  return envelope.data;
}
