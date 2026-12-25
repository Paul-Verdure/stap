import type { ApiErrorBody, ApiErrorCode } from "@stap/core/api-types";
import { NextResponse } from "next/server";
import type { z } from "zod";

import { getBearerUser } from "@/lib/auth/bearer";

/* ===========================================================================
   /api/v1 plumbing: bearer auth, one error shape, zod input validation.
   ---------------------------------------------------------------------------
   Every route is written as `export const GET = apiRoute(async (req, user) =>
   …)`. The wrapper resolves the bearer token (401 without one), turns an
   ApiError thrown anywhere inside into `{ error: code }` with its status, and
   anything else into a logged 500 — so a route body only ever deals with the
   happy path and the domain's own refusals.

   The proxy matcher excludes /api: the bearer token is the only credential
   these routes accept, never the web's session cookie.
=========================================================================== */

const STATUS: Record<ApiErrorCode, number> = {
  unauthorized: 401,
  invalid_input: 400,
  not_onboarded: 409,
  already_onboarded: 409,
  challenge_expired: 409,
  internal_error: 500,
};

/** Thrown inside a route to answer with `{ error: code }`. */
export class ApiError extends Error {
  constructor(public readonly code: ApiErrorCode) {
    super(code);
  }
}

/** The single error response every /api/v1 failure goes through. */
export function apiError(code: ApiErrorCode): NextResponse<ApiErrorBody> {
  return NextResponse.json({ error: code }, { status: STATUS[code] });
}

export type ApiUser = { id: string };

/** Wrap a route handler with bearer auth and the error contract. */
export function apiRoute(
  handler: (request: Request, user: ApiUser) => Promise<Response>,
): (request: Request) => Promise<Response> {
  return publicRoute(async (request) => {
    const user = await getBearerUser(request);
    if (!user) return apiError("unauthorized");
    return handler(request, user);
  });
}

/**
 * Same error contract, no authentication: only for data that is the same for
 * everyone and needed before an account exists (the onboarding catalog).
 */
export function publicRoute(
  handler: (request: Request) => Promise<Response>,
): (request: Request) => Promise<Response> {
  return async (request) => {
    try {
      return await handler(request);
    } catch (error) {
      if (error instanceof ApiError) return apiError(error.code);
      console.error(`${request.method} ${new URL(request.url).pathname}:`, error);
      return apiError("internal_error");
    }
  };
}

/** Validate the query string against `schema`; 400 `invalid_input` if not. */
export function parseQuery<S extends z.ZodType>(
  request: Request,
  schema: S,
): z.output<S> {
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const result = schema.safeParse(params);
  if (!result.success) throw new ApiError("invalid_input");
  return result.data;
}

/** Validate the JSON body against `schema`; 400 `invalid_input` if not. */
export async function parseBody<S extends z.ZodType>(
  request: Request,
  schema: S,
): Promise<z.output<S>> {
  const json = await request.json().catch(() => undefined);
  const result = schema.safeParse(json);
  if (!result.success) throw new ApiError("invalid_input");
  return result.data;
}
