import { db } from "@/lib/db";
import type { OnboardingPayload } from "@/lib/onboarding";
import { isValidOnboardingPayload, safeLocale } from "@/lib/services/rules";
import { DEFAULT_TIMEZONE, isValidTimezone } from "@/lib/timezone";

/* ===========================================================================
   Onboarding completion — turns an authenticated identity into a profile.
   ---------------------------------------------------------------------------
   Called once the sign-up code is verified, by the web flow today and by the
   native onboarding (POST /api/v1/onboarding) later. `userId` comes from the
   caller's own authentication; every write is scoped to it.
=========================================================================== */

export type CompleteState = { status: "done" | "error" };

export async function completeOnboarding(
  userId: string,
  payload: OnboardingPayload,
  options: {
    /**
     * The OS permission answer, sent by the native app (ADR 0007). The web
     * flow never asks, so it leaves the column as it is.
     */
    notificationsEnabled?: boolean;
  } = {},
): Promise<CompleteState> {
  // Server-side validation (defense in depth — never trust the client).
  if (!isValidOnboardingPayload(payload)) return { status: "error" };

  // Map the selected slugs to catalog ids (ignores any unknown slug).
  const ctx = await db.lifeContext.findMany({
    where: { slug: { in: payload.contexts } },
    select: { id: true },
  });

  // Reset the context selection then write the profile + the join rows
  // atomically.
  await db.$transaction([
    db.userLifeContext.deleteMany({ where: { userId } }),
    db.user.update({
      where: { id: userId },
      data: {
        displayName: payload.firstName.trim(),
        uiLocale: safeLocale(payload.locale),
        level: payload.level,
        frequency: payload.frequency,
        reminderTime: payload.reminderTime,
        // A zone the sender cannot resolve would break the reminder query for
        // everyone, so an unrecognized one falls back rather than being stored.
        timezone: isValidTimezone(payload.timezone)
          ? payload.timezone
          : DEFAULT_TIMEZONE,
        notificationsEnabled: options.notificationsEnabled,
        onboardedAt: new Date(),
        lifeContexts: { create: ctx.map((c) => ({ lifeContextId: c.id })) },
      },
    }),
  ]);

  return { status: "done" };
}
