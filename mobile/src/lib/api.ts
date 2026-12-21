import { supabase } from "./supabase";

// Shape of GET /api/v1/today (app/api/v1/today/route.ts in the web app).
export type Today = {
  user: {
    name: string | null;
    locale: "en" | "fr";
    reminderTime: string | null;
    timezone: string | null;
  };
  challenge: {
    id: string;
    date: string;
    state: "PENDING" | "PREPARED" | "DONE" | "SKIPPED" | "MISSED";
    phrase: {
      slug: string;
      nl: string;
      ipa: string;
      phonetic: string;
      meaning: string;
      situation: string;
      tips: string[];
      context: string | null;
      audioUrl: string | null;
      reply: { nl: string; meaning: string; audioUrl: string | null } | null;
    };
  } | null;
};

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
