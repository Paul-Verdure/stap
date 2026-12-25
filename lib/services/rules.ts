import { MAX_HEARD_WORDS } from "@stap/core/challenge-config";
import { LOCALES, type Locale } from "@stap/core/locales";

import {
  FREQUENCIES,
  LEVELS,
  MAX_CONTEXTS,
  REMINDER_SLOTS,
  type Frequency,
  type OnboardingPayload,
} from "@/lib/onboarding";

/* ===========================================================================
   Input rules shared by the services — pure, so they are unit-tested.
   ---------------------------------------------------------------------------
   The services (lib/services/*) are called by both the web's server actions
   and the /api/v1 routes, and neither caller can be trusted to have checked
   anything: a server action receives whatever the browser posts. These are
   the domain rules the services enforce before they write; the API layer adds
   a zod shape check in front (lib/api/http.ts), never instead.
=========================================================================== */

export { MAX_HEARD_WORDS };

/** Trim, drop the blanks, cap the count. */
export function normalizeHeardWords(words: string[]): string[] {
  return words
    .map((w) => w.trim())
    .filter(Boolean)
    .slice(0, MAX_HEARD_WORDS);
}

/** The optional story of a validation: trimmed, null when empty. */
export function normalizeStory(story: string): string | null {
  return story.trim() || null;
}

/** A known UI locale, or the default one. */
export function safeLocale(locale: string): Locale {
  return (LOCALES as readonly string[]).includes(locale)
    ? (locale as Locale)
    : LOCALES[0];
}

/**
 * Whether an onboarding payload may be written: a name, a known level and
 * frequency, and 1 to MAX_CONTEXTS contexts.
 */
export function isValidOnboardingPayload(payload: OnboardingPayload): boolean {
  return (
    payload.firstName.trim().length > 0 &&
    LEVELS.includes(payload.level) &&
    FREQUENCIES.includes(payload.frequency) &&
    payload.contexts.length >= 1 &&
    payload.contexts.length <= MAX_CONTEXTS
  );
}

/**
 * The reminder to store for a frequency: "Own pace" forces it off, otherwise
 * a canonical slot or null. `undefined` means the pair is invalid.
 */
export function resolveReminder(
  frequency: Frequency,
  reminderTime: string | null,
): string | null | undefined {
  if (!FREQUENCIES.includes(frequency)) return undefined;
  const reminder = frequency === "OWN_PACE" ? null : reminderTime;
  if (reminder !== null && !(REMINDER_SLOTS as readonly string[]).includes(reminder)) {
    return undefined;
  }
  return reminder;
}
