/* ===========================================================================
   Onboarding option sets — shared by the web flow, the native flow, the
   Profile editors and the server-side validation.
   ---------------------------------------------------------------------------
   Pure constants and types: the web's `lib/onboarding.ts` re-exports them, and
   the native app imports them from here, so a new level or slot cannot reach
   one client and not the other.
=========================================================================== */

/** CEFR band picked at onboarding. Mirrors the `Level` enum. */
export type DutchLevel = "A0" | "A1" | "A2" | "B1" | "B2";

/** How often the user means to practise. Mirrors `ChallengeFrequency`. */
export type Frequency = "DAILY" | "THREE_PER_WEEK" | "OWN_PACE";

export const LEVELS: DutchLevel[] = ["A0", "A1", "A2", "B1", "B2"];
export const FREQUENCIES: Frequency[] = ["DAILY", "THREE_PER_WEEK", "OWN_PACE"];

/* Reminder slots.

   These are LOCAL wall-clock times, read in the user's own `timezone`. The
   web sender converts per user with `AT TIME ZONE`; the native app schedules
   a local notification at the slot directly. A fourth slot is a one-line
   change here plus its copy. */
export const REMINDER_SLOTS = ["08:00", "12:00", "18:00"] as const;

export type ReminderSlot = (typeof REMINDER_SLOTS)[number];

/** Time-of-day key each slot is presented as. Drives the message catalog. */
export const REMINDER_SLOT_KEYS: Record<ReminderSlot, string> = {
  "08:00": "morning",
  "12:00": "midday",
  "18:00": "evening",
};

export const MAX_CONTEXTS = 4;

/**
 * The reminder preselected when a frequency is picked (ADR 0007: reminders on
 * by default). "Own pace" gets no daily reminder.
 */
export const DEFAULT_REMINDER: Record<Frequency, ReminderSlot | null> = {
  DAILY: "12:00",
  THREE_PER_WEEK: "18:00",
  OWN_PACE: null,
};

/** Validated challenges a week the frequency aims at (ADR 0007). */
export const WEEKLY_TARGET: Record<Frequency, number> = {
  DAILY: 5,
  THREE_PER_WEEK: 3,
  OWN_PACE: 1,
};
