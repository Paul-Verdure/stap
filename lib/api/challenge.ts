import { NextResponse } from "next/server";

import { ApiError } from "@/lib/api/http";
import { isTodaysChallenge } from "@/lib/services/challenge";
import { getToday } from "@/lib/services/today";

/** Refuse to act on a challenge that is not the current day's. */
export async function requireTodaysChallenge(userId: string, challengeId: string) {
  if (!(await isTodaysChallenge(userId, challengeId))) throw new ApiError("challenge_expired");
}

/**
 * Every transition answers with the refreshed /today body, so the app replaces
 * its cache with what was really written instead of guessing the new state.
 */
export async function todayResponse(userId: string) {
  const today = await getToday(userId);
  if (!today) throw new ApiError("not_onboarded");
  return NextResponse.json(today);
}
