import type { TodayResponse } from "@stap/core/api-types";

import { supabase } from "./supabase";

// Shape of GET /api/v1/today, shared with the web route through @stap/core.
export type Today = TodayResponse;

export class ApiError extends Error {
  constructor(public status: number, public code: string) {
    super(code);
  }
}

const BASE = process.env.EXPO_PUBLIC_API_URL ?? "https://stap-nine.vercel.app";

export async function fetchToday(): Promise<Today> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new ApiError(401, "unauthorized");

  const res = await fetch(`${BASE}/api/v1/today`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(res.status, body.error ?? "http_error");
  }
  return res.json();
}
