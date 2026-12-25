import type { ProfileUpdateRequest } from "@stap/core/api-types";
import { z } from "zod";

import { OnboardingBody } from "@/lib/api/onboarding-schema";

/* ===========================================================================
   PATCH /api/v1/profile body. Each field has the shape the onboarding accepts
   for it, so a value valid at sign-up stays valid in the Profile. Everything
   that can be refused is refused here, before the first write.
=========================================================================== */

const { locale, level, contexts, frequency, reminderTime, notificationsEnabled } =
  OnboardingBody.shape;

export const ProfileUpdateBody = z
  .strictObject({
    locale: locale.optional(),
    level: level.optional(),
    contexts: contexts.optional(),
    frequency: frequency.optional(),
    reminderTime: reminderTime.optional(),
    notificationsEnabled: notificationsEnabled.optional(),
  })
  .refine((b) => Object.values(b).some((v) => v !== undefined), "nothing to update")
  .refine((b) => (b.frequency === undefined) === (b.reminderTime === undefined), {
    message: "frequency and reminderTime go together",
    path: ["reminderTime"],
  })
  .refine((b) => b.frequency !== "OWN_PACE" || b.reminderTime === null, {
    message: "OWN_PACE takes no reminder",
    path: ["reminderTime"],
  }) satisfies z.ZodType<ProfileUpdateRequest>;
