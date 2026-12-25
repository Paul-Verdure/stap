import type { ApiErrorBody, ApiErrorCode } from "@stap/core/api-types";

import { supabase } from "./supabase";

/* ===========================================================================
   /api/v1 client: one fetch helper for every endpoint.
   ---------------------------------------------------------------------------
   Adds the Supabase access token as a bearer, and turns any failure into an
   ApiError carrying a typed code: the server's `{ error: code }` when it sent
   one, `network_error` when the request never got an answer.
=========================================================================== */

const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? "https://stap-nine.vercel.app";

/** A page of the web app, which serves the API from the same origin. */
export const webUrl = (path: string) => `${BASE_URL}${path}`;

export type ClientErrorCode = ApiErrorCode | "network_error";

const SERVER_CODES: readonly ApiErrorCode[] = [
  "unauthorized",
  "not_onboarded",
  "already_onboarded",
  "invalid_input",
  "internal_error",
];

export class ApiError extends Error {
  constructor(
    readonly code: ClientErrorCode,
    /** HTTP status, or 0 when there was no response. */
    readonly status: number,
  ) {
    super(code);
    this.name = "ApiError";
  }
}

export function isApiError(error: unknown, code?: ClientErrorCode): error is ApiError {
  return error instanceof ApiError && (code === undefined || error.code === code);
}

function codeFromBody(body: unknown, status: number): ApiErrorCode {
  const code = (body as Partial<ApiErrorBody> | null)?.error;
  if (code && SERVER_CODES.includes(code)) return code;
  // A body we do not recognize (proxy page, HTML error): fall back on the status.
  return status === 401 ? "unauthorized" : "internal_error";
}

/**
 * Call an /api/v1 endpoint. `auth: false` is only for the public ones (the
 * onboarding catalog), which the app reads before an account exists.
 */
export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
  { auth = true }: { auth?: boolean } = {},
): Promise<T> {
  let token: string | undefined;
  if (auth) {
    const { data } = await supabase.auth.getSession();
    token = data.session?.access_token;
    if (!token) throw new ApiError("unauthorized", 401);
  }

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      ...init,
      headers: {
        Accept: "application/json",
        ...(init.body ? { "Content-Type": "application/json" } : null),
        ...init.headers,
        ...(token ? { Authorization: `Bearer ${token}` } : null),
      },
    });
  } catch {
    throw new ApiError("network_error", 0);
  }

  if (!res.ok) {
    const body: unknown = await res.json().catch(() => null);
    throw new ApiError(codeFromBody(body, res.status), res.status);
  }
  return (await res.json()) as T;
}
