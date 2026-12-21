"use server";

import { getLocale } from "next-intl/server";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth/user";
import * as challenge from "@/lib/services/challenge";
import type { Feeling, SaveValidationResult } from "@/lib/services/challenge";

export type { SaveValidationResult } from "@/lib/services/challenge";

// Thin web wrappers over lib/services/challenge: authenticate from the session
// cookie, call the service, then navigate the way the web flow expects.

// Commit to the daily challenge, then return to Home (which renders State 2).
export async function markPrepared() {
  const locale = await getLocale();
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  await challenge.markPrepared(user.id);
  redirect(`/${locale}/today`);
}

// "No chance today", then return Home.
export async function markNoChance() {
  const locale = await getLocale();
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  await challenge.markNoChance(user.id);
  redirect(`/${locale}/today`);
}

// Validate today's challenge; returns the refreshed weekly rhythm.
export async function saveValidation(
  feeling: Feeling,
  story: string,
  heardWords: string[],
): Promise<SaveValidationResult> {
  const user = await getCurrentUser();
  if (!user) return { status: "error" };

  return challenge.saveValidation(user.id, { feeling, story, heardWords });
}
