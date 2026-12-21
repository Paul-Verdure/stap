/* ===========================================================================
   /api/v1 contract — the shapes the web API returns and the native app reads.
   ---------------------------------------------------------------------------
   Types only, no runtime: the server builds these objects (app/api/v1/**) and
   the client trusts them, so both sides importing the same declaration is what
   keeps them from drifting. Dates travel as "YYYY-MM-DD" strings (UTC day key,
   see date.ts), never as Date objects.
=========================================================================== */

import type { Locale } from "./locales";

/**
 * Every /api/v1 error body. `code` is a stable snake_case identifier the client
 * switches on (and localizes); it is never a human sentence.
 */
export type ApiErrorBody = { error: ApiErrorCode };

export type ApiErrorCode =
  /** Missing, malformed or expired bearer token. 401. */
  | "unauthorized"
  /** Authenticated, but onboarding is not finished: no profile yet. 409. */
  | "not_onboarded"
  /** The request body or query failed validation. 400. */
  | "invalid_input"
  /** Anything unexpected on the server. 500. */
  | "internal_error";

/** Lifecycle of a day's challenge. Mirrors the `ChallengeState` enum. */
export type ChallengeState = "PENDING" | "PREPARED" | "DONE" | "SKIPPED" | "MISSED";

/** GET /api/v1/today — the signed-in user and the day's challenge. */
export type TodayResponse = {
  user: {
    name: string | null;
    locale: Locale;
    /** "HH:MM" in the user's own timezone, or null when no reminder is set. */
    reminderTime: string | null;
    /** IANA zone, e.g. "Europe/Amsterdam". */
    timezone: string | null;
  };
  /** Null when the catalog has nothing to serve (should not happen in prod). */
  challenge: {
    id: string;
    /** "YYYY-MM-DD", the UTC day key. */
    date: string;
    state: ChallengeState;
    phrase: TodayPhrase;
  } | null;
};

/** The day's phrase, already localized to the requested UI locale. */
export type TodayPhrase = {
  slug: string;
  nl: string;
  ipa: string;
  phonetic: string;
  meaning: string;
  situation: string;
  tips: string[];
  /** Name of the user's life context this phrase belongs to, if any. */
  context: string | null;
  /** Public URL of the recorded clip, or null when none was generated. */
  audioUrl: string | null;
  /** The likely answer from the other person, when the catalog has one. */
  reply: { nl: string; meaning: string | null; audioUrl: string | null } | null;
};
