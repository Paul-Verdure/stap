import type { ProfileResponse } from "@stap/core/api-types";
import { NextResponse } from "next/server";

import { ApiError, apiRoute, parseBody } from "@/lib/api/http";
import { ProfileUpdateBody } from "@/lib/api/profile-schema";
import { updatePreference } from "@/lib/services/preferences";
import {
  getProfile,
  updateContexts,
  updateFrequency,
  updateLevel,
  updateLocale,
} from "@/lib/services/profile";

async function readProfile(userId: string): Promise<ProfileResponse> {
  const profile = await getProfile(userId);
  if (!profile) throw new ApiError("not_onboarded");
  return profile;
}

// GET /api/v1/profile — the signed-in user's settings (ProfileResponse in
// @stap/core/api-types).
export const GET = apiRoute(async (_request, user) =>
  NextResponse.json(await readProfile(user.id)),
);

// PATCH /api/v1/profile — change some settings (ProfileUpdateRequest), answer
// the profile as stored. The services own the rules and the writes.
export const PATCH = apiRoute(async (request, user) => {
  const body = await parseBody(request, ProfileUpdateBody);
  // An unfinished sign-up has no settings to edit: POST /onboarding does that.
  await readProfile(user.id);

  const { locale, level, contexts, frequency, reminderTime, notificationsEnabled } = body;
  // Contexts first: an all-unknown selection is the one refusal the schema
  // cannot see, and it must come before anything is written.
  const writes = [
    contexts !== undefined && (() => updateContexts(user.id, contexts)),
    level !== undefined && (() => updateLevel(user.id, level)),
    locale !== undefined && (() => updateLocale(user.id, locale)),
    frequency !== undefined &&
      reminderTime !== undefined &&
      (() => updateFrequency(user.id, frequency, reminderTime)),
    notificationsEnabled !== undefined &&
      (() => updatePreference(user.id, "notifications", notificationsEnabled)),
  ];
  for (const write of writes) {
    if (write && (await write()).status !== "done") throw new ApiError("invalid_input");
  }
  return NextResponse.json(await readProfile(user.id));
});
