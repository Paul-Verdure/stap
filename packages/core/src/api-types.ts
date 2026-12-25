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

/** GET /api/v1/profile — the account and every setting the app can edit. */
export type ProfileResponse = {
  email: string;
  displayName: string | null;
  locale: Locale;
  level: DutchLevel | null;
  /** Life-context slugs; names come from `GET /life-contexts`. */
  contexts: string[];
  frequency: Frequency | null;
  /** Local "HH:mm" slot, or null for none. */
  reminderTime: string | null;
  /** The stored choice. Whether the OS allows them is the device's to say. */
  notificationsEnabled: boolean;
};

/**
 * PATCH /api/v1/profile — change some settings; answers the whole profile
 * (ProfileResponse) as stored. At least one field. `frequency` and
 * `reminderTime` only make sense together, so they are sent together.
 */
export type ProfileUpdateRequest = {
  locale?: Locale;
  level?: DutchLevel;
  /** 1 to 4 slugs, no duplicates. Replaces the current selection. */
  contexts?: string[];
  frequency?: Frequency;
  /** Must be null for OWN_PACE. */
  reminderTime?: string | null;
  notificationsEnabled?: boolean;
};

/** GET /api/v1/account/export — everything Stap holds about the user (GDPR). */
export type AccountExport = {
  exportedAt: string;
  profile: {
    email: string;
    displayName: string | null;
    uiLocale: string;
    level: string | null;
    frequency: string | null;
    reminderTime: string | null;
    createdAt: string;
    onboardedAt: string | null;
    lifeContexts: string[];
  };
  journal: {
    date: string;
    feeling: string | null;
    phrase: string;
    meaningEn: string;
    meaningFr: string;
    note: string | null;
    heardWords: string[];
    savedAt: string;
  }[];
  challenges: {
    date: string;
    state: string;
    feeling: string | null;
    phrase: string;
  }[];
};

/** DELETE /api/v1/account success body. The account is gone for good. */
export type AccountDeletedResponse = { deleted: true };
