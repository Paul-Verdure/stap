import type { OnboardingResponse } from "@stap/core/api-types";
import { NextResponse } from "next/server";

import { ApiError, apiRoute, parseBody } from "@/lib/api/http";
import { db } from "@/lib/db";
import { OnboardingBody } from "@/lib/api/onboarding-schema";
import { completeOnboarding } from "@/lib/services/onboarding";

// POST /api/v1/onboarding — write the native onboarding's answers for the
// signed-in user (OnboardingRequest in @stap/core/api-types). The bearer token
// the emailed code produced is the only identity used; the body never names a
// user.
export const POST = apiRoute(async (request, user) => {
  const body = await parseBody(request, OnboardingBody);
  // "Create my account" with an email that already has a profile signs into
  // that account: its answers stay as they are rather than being replaced.
  const existing = await db.user.findUnique({
    where: { id: user.id },
    select: { onboardedAt: true },
  });
  if (existing?.onboardedAt) throw new ApiError("already_onboarded");
  const result = await completeOnboarding(
    user.id,
    {
      firstName: body.displayName,
      locale: body.locale,
      level: body.level,
      contexts: body.contexts,
      frequency: body.frequency,
      reminderTime: body.reminderTime,
      timezone: body.timezone,
    },
    { notificationsEnabled: body.notificationsEnabled },
  );
  if (result.status !== "done") throw new ApiError("invalid_input");
  return NextResponse.json({ onboarded: true } satisfies OnboardingResponse);
});
