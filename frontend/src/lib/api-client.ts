import { getAccessToken, setAccessToken } from "./auth-token";
import type { AuthSessionResponse } from "./types/auth";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") || "http://localhost:4000/api/v1";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
    public readonly requestId?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface ApiSuccessEnvelope<T, M = Record<string, unknown>> {
  success: true;
  data: T;
  meta?: M;
  requestId?: string;
}

interface ApiErrorEnvelope {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
  requestId?: string;
}

let inflightRefresh: Promise<AuthSessionResponse | null> | null = null;

export async function refreshAccessToken(): Promise<AuthSessionResponse | null> {
  if (inflightRefresh) return inflightRefresh;

  inflightRefresh = (async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: "POST",
        credentials: "include",
        headers: { Accept: "application/json" },
      });

      if (!res.ok) {
        setAccessToken(null);
        return null;
      }

      const json = (await res.json()) as ApiSuccessEnvelope<AuthSessionResponse>;
      if (json.success && json.data?.accessToken) {
        setAccessToken(json.data.accessToken);
        return json.data;
      }
      setAccessToken(null);
      return null;
    } catch {
      setAccessToken(null);
      return null;
    } finally {
      inflightRefresh = null;
    }
  })();

  return inflightRefresh;
}

export interface ApiFetchOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  skipAuthRefresh?: boolean;
}

export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { body, skipAuthRefresh = false, headers: customHeaders, ...rest } = options;

  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  const buildHeaders = (): HeadersInit => {
    const token = getAccessToken();
    return {
      Accept: "application/json",
      ...(body !== undefined && !isFormData ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(customHeaders ?? {}),
    };
  };

  const serializeBody = (): BodyInit | undefined => {
    if (body === undefined) return undefined;
    if (isFormData) return body;
    return JSON.stringify(body);
  };

  const url = path.startsWith("http") ? path : `${API_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;

  let res = await fetch(url, {
    ...rest,
    credentials: "include",
    headers: buildHeaders(),
    body: serializeBody(),
  });

  if (res.status === 401 && !skipAuthRefresh && !path.startsWith("/auth/")) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      res = await fetch(url, {
        ...rest,
        credentials: "include",
        headers: buildHeaders(),
        body: serializeBody(),
      });
    }
  }

  const contentType = res.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    if (!res.ok) {
      throw new ApiError(res.status, "HTTP_ERROR", `Request failed with status ${res.status}`);
    }
    return undefined as T;
  }

  const payload = (await res.json()) as ApiSuccessEnvelope<T> | ApiErrorEnvelope;

  if (!res.ok || !payload.success) {
    const errPayload = payload as ApiErrorEnvelope;
    throw new ApiError(
      res.status,
      errPayload.error?.code || "API_ERROR",
      errPayload.error?.message || "Something went wrong",
      errPayload.error?.details,
      errPayload.requestId,
    );
  }

  return payload.data;
}


export async function apiFetchEnvelope<T, M = Record<string, unknown>>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<{ data: T; meta?: M }> {
  const { body, skipAuthRefresh = false, headers: customHeaders, ...rest } = options;
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  const buildHeaders = (): HeadersInit => {
    const token = getAccessToken();
    return {
      Accept: "application/json",
      ...(body !== undefined && !isFormData ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(customHeaders ?? {}),
    };
  };

  const serializeBody = (): BodyInit | undefined => {
    if (body === undefined) return undefined;
    if (isFormData) return body;
    return JSON.stringify(body);
  };

  const url = path.startsWith("http")
    ? path
    : `${API_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;

  let res = await fetch(url, {
    ...rest,
    credentials: "include",
    headers: buildHeaders(),
    body: serializeBody(),
  });

  if (res.status === 401 && !skipAuthRefresh && !path.startsWith("/auth/")) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      res = await fetch(url, {
        ...rest,
        credentials: "include",
        headers: buildHeaders(),
        body: serializeBody(),
      });
    }
  }

  const payload = (await res.json()) as ApiSuccessEnvelope<T, M> | ApiErrorEnvelope;
  if (!res.ok || !payload.success) {
    const errPayload = payload as ApiErrorEnvelope;
    throw new ApiError(
      res.status,
      errPayload.error?.code || "API_ERROR",
      errPayload.error?.message || "Something went wrong",
      errPayload.error?.details,
      errPayload.requestId,
    );
  }

  return { data: payload.data, meta: payload.meta };
}
