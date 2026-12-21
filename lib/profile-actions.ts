"use server";

import type { Locale } from "@stap/core/locales";

import { getCurrentUser } from "@/lib/auth/user";
import type { DutchLevel, Frequency } from "@/lib/onboarding";
import * as profile from "@/lib/services/profile";
import type { SetupResult } from "@/lib/services/profile";

export type { SetupResult } from "@/lib/services/profile";

/* ===========================================================================
   Profile "My setup" writes (G8) — thin wrappers over lib/services/profile:
   authenticate from the session cookie, then let the service validate and
   write.
=========================================================================== */

export async function updateLevel(level: DutchLevel): Promise<SetupResult> {
  const user = await getCurrentUser();
  if (!user) return { status: "error" };
  return profile.updateLevel(user.id, level);
}

export async function updateContexts(slugs: string[]): Promise<SetupResult> {
  const user = await getCurrentUser();
  if (!user) return { status: "error" };
  return profile.updateContexts(user.id, slugs);
}

export async function updateLocale(locale: Locale): Promise<SetupResult> {
  const user = await getCurrentUser();
  if (!user) return { status: "error" };
  return profile.updateLocale(user.id, locale);
}

export async function updateFrequency(
  frequency: Frequency,
  reminderTime: string | null,
): Promise<SetupResult> {
  const user = await getCurrentUser();
  if (!user) return { status: "error" };
  return profile.updateFrequency(user.id, frequency, reminderTime);
}
