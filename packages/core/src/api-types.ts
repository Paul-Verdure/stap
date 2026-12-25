/* ===========================================================================
   /api/v1 contract — the shapes the web API returns and the native app reads.
   ---------------------------------------------------------------------------
   Types only, no runtime: the server builds these objects (app/api/v1/**) and
   the client trusts them, so both sides importing the same declaration is what
   keeps them from drifting. Dates travel as "YYYY-MM-DD" strings (UTC day key,
   see date.ts), never as Date objects.
=========================================================================== */

import type { Locale } from "./locales";
import type { DutchLevel, Frequency } from "./onboarding";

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
  /**
   * Onboarding was already finished for this account: the answers are not
   * written again, so an existing profile is never overwritten. 409.
   */
  | "already_onboarded"
  /**
   * The challenge acted on is no longer the current one (the day rolled over
   * since the app loaded it): refetch /today. 409.
   */
  | "challenge_expired"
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
    /** Drives the reminder schedule and the weekly target (ADR 0007). */
    frequency: Frequency;
    /** The account preference; the OS permission is the device's own. */
    notificationsEnabled: boolean;
  };
  /** Progress towards the weekly target. Weeks start on Monday, local time. */
  week: {
    /** Challenges validated (DONE) since Monday, whatever the feeling. */
    done: number;
    target: number;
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

/** How an attempt felt. MISSED still counts as a step. Mirrors `Feeling`. */
export type Feeling = "AT_EASE" | "HESITANT" | "MISSED";

/**
 * POST /api/v1/challenge/prepare and /challenge/no-chance. Both, like
 * /challenge/validate, answer with the refreshed TodayResponse. A challenge
 * already past the requested state is left as it is.
 */
export type ChallengeRequest = {
  /** The challenge on screen; 409 `challenge_expired` once it is not today's. */
  challengeId: string;
};

/** POST /api/v1/challenge/validate. */
export type ValidateChallengeRequest = ChallengeRequest & {
  feeling: Feeling;
  /** Optional, up to MAX_STORY_LENGTH; empty for none. */
  story: string;
  /** Up to MAX_HEARD_WORDS. */
  heardWords: string[];
};

/**
 * GET /api/v1/challenge/upcoming — the phrase each coming day gets if the user
 * does not open Stap before it, for the text of the scheduled reminders.
 * Nothing is reserved: opening the app, or changing level or contexts, can
 * change the days after, so the app reads it again each time it reschedules.
 */
export type UpcomingResponse = {
  days: {
    /** "YYYY-MM-DD", the UTC day key. */
    date: string;
    nl: string;
    /** Name of the user's life context the phrase belongs to, if any. */
    context: string | null;
  }[];
};

/**
 * POST /api/v1/onboarding — the answers collected by the native onboarding,
 * sent once the emailed code has signed the user in. Writing them is what
 * turns the fresh identity into a profile (`GET /today` stops answering 409).
 */
export type OnboardingRequest = {
  /** First name the app greets the user with. Trimmed, 1–50 characters. */
  displayName: string;
  /** Interface language picked on the first screen. */
  locale: Locale;
  level: DutchLevel;
  /** Life-context slugs from `GET /life-contexts`, 1 to 4, no duplicates. */
  contexts: string[];
  frequency: Frequency;
  /**
   * Local "HH:mm" reminder slot ("08:00", "12:00" or "18:00"), or null for
   * none. Must be null for OWN_PACE, which has no daily reminder (ADR 0007).
   */
  reminderTime: string | null;
  /** IANA zone of the device, e.g. "Europe/Amsterdam". */
  timezone: string;
  /** What the OS answered to the notification permission ask. */
  notificationsEnabled: boolean;
};

/** POST /api/v1/onboarding success body. */
export type OnboardingResponse = { onboarded: true };

/**
 * GET /api/v1/life-contexts — the catalog the onboarding offers, localized.
 * Public: the native flow shows it before the account exists.
 */
export type LifeContextsResponse = {
  contexts: { slug: string; name: string }[];
};
