import type { OnboardingRequest } from "@stap/core/api-types";
import { LOCALES } from "@stap/core/locales";
import { z } from "zod";

import {
  FREQUENCIES,
  LEVELS,
  MAX_CONTEXTS,
  REMINDER_SLOTS,
  type DutchLevel,
  type Frequency,
} from "@/lib/onboarding";

/* ===========================================================================
   POST /api/v1/onboarding body — the shape check in front of the service.
   ---------------------------------------------------------------------------
   Kept apart from the route so it is unit-tested without Next or a database.
   The onboarding service still runs its own domain rules behind it
   (lib/services/rules.ts): this schema only refuses what is malformed.
=========================================================================== */

/** Longest first name accepted; the greeting has to fit on one line. */
export const MAX_DISPLAY_NAME = 50;

export const OnboardingBody = z
  .object({
    displayName: z.string().trim().min(1).max(MAX_DISPLAY_NAME),
    locale: z.enum(LOCALES),
    level: z.enum(LEVELS as [DutchLevel, ...DutchLevel[]]),
    contexts: z
      .array(z.string().trim().min(1).max(64))
      .min(1)
      .max(MAX_CONTEXTS)
      .refine((slugs) => new Set(slugs).size === slugs.length, "duplicate context"),
    frequency: z.enum(FREQUENCIES as [Frequency, ...Frequency[]]),
    reminderTime: z.enum(REMINDER_SLOTS).nullable(),
    // Shape only: the service swaps an unknown zone for the default rather
    // than failing a sign-up over a device setting.
    timezone: z.string().min(1).max(64),
    notificationsEnabled: z.boolean(),
  })
  // "Own pace" has no daily reminder (ADR 0007): a slot with it is a client bug.
  .refine((b) => b.frequency !== "OWN_PACE" || b.reminderTime === null, {
    message: "OWN_PACE takes no reminder",
    path: ["reminderTime"],
  }) satisfies z.ZodType<OnboardingRequest>;
