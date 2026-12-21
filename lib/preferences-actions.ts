"use server";

import { revalidatePath } from "next/cache";

import { getCurrentUser } from "@/lib/auth/user";
import { isValidTimezone } from "@/lib/timezone";
import * as preferences from "@/lib/services/preferences";
import type {
  PreferenceKey,
  PreferenceResult,
} from "@/lib/services/preferences";

export type {
  PreferenceKey,
  PreferenceResult,
} from "@/lib/services/preferences";

/* ===========================================================================
   Preference writes (G9) — thin wrappers over lib/services/preferences.
   ---------------------------------------------------------------------------
   The Notifications and Sound toggles persist in dedicated User columns.
   notificationsEnabled additionally gates whether a Web Push subscription is
   kept active (G9 step 3).
=========================================================================== */

export async function updatePreference(
  key: PreferenceKey,
  value: boolean,
): Promise<PreferenceResult> {
  const user = await getCurrentUser();
  if (!user) return { status: "error" };

  const result = await preferences.updatePreference(user.id, key, value);
  // Refresh the profile so the stored value flows back as a prop (this is what
  // surfaces a one-time localStorage backfill without a client setState).
  if (result.status === "done") revalidatePath("/[locale]/profile", "page");
  return result;
}

/** Record the browser's timezone when it no longer matches what is stored. */
export async function syncTimezone(
  timezone: string,
): Promise<PreferenceResult> {
  // Checked before authenticating, as before: an invalid zone costs nothing.
  if (!isValidTimezone(timezone)) return { status: "error" };

  const user = await getCurrentUser();
  if (!user) return { status: "error" };

  const result = await preferences.syncTimezone(user.id, timezone);
  if (result.status === "done") revalidatePath("/[locale]/profile", "page");
  return result;
}
