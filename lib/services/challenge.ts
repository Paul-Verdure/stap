import type { Feeling } from "@stap/core/api-types";
import { dateOnlyUTC } from "@stap/core/date";

import { countSteps, type RhythmDay } from "@/components/ui/rhythm";
import { getWeekRhythm } from "@/lib/challenge";
import { db } from "@/lib/db";
import { normalizeHeardWords, normalizeStory } from "@/lib/services/rules";

/* ===========================================================================
   Daily-challenge state transitions, for any authenticated caller.
   ---------------------------------------------------------------------------
   Every write is scoped to `userId` (Prisma connects as the table owner and
   bypasses RLS, so this scope IS the authorization). The caller has already
   established who the user is: a server action via the session cookie, an
   /api/v1 route via the bearer token.
=========================================================================== */

export type { Feeling };

export type ValidationInput = {
  feeling: Feeling;
  story: string;
  heardWords: string[];
};

export type SaveValidationResult =
  | { status: "ok"; rhythm: RhythmDay[]; steps: number }
  | { status: "error" };

/**
 * Whether `challengeId` is the user's challenge for the current day. The
 * transitions below always act on today's row; a client that kept an older one
 * on screen asks first, so it never changes a phrase the user has not seen.
 */
export async function isTodaysChallenge(
  userId: string,
  challengeId: string,
): Promise<boolean> {
  const challenge = await db.challenge.findUnique({
    where: { userId_date: { userId, date: dateOnlyUTC() } },
    select: { id: true },
  });
  return challenge?.id === challengeId;
}

// Commit to the daily challenge: PENDING -> PREPARED, stamping preparedAt.
// updateMany (scoped to the user + PENDING) is a safe no-op if the challenge
// was already prepared, done or skipped — it never clobbers a later state.
export async function markPrepared(userId: string): Promise<void> {
  await db.challenge.updateMany({
    where: { userId, date: dateOnlyUTC(), state: "PENDING" },
    data: { state: "PREPARED", preparedAt: new Date() },
  });
}

// "No chance today" — a non-attempt. Mark the challenge SKIPPED (the rhythm
// "skip" dot) without recording a feeling or a journal entry. Only from a
// not-yet-validated state, so it never overrides a DONE.
export async function markNoChance(userId: string): Promise<void> {
  await db.challenge.updateMany({
    where: {
      userId,
      date: dateOnlyUTC(),
      state: { in: ["PENDING", "PREPARED"] },
    },
    data: { state: "SKIPPED" },
  });
}

// Validate today's challenge: record the feeling, mark it DONE, write the
// journal entry (optional story + free-text heard words) and log the day's
// activity — all in one transaction. Returns the refreshed weekly rhythm so
// the confirmation can render its summary; "error" when there is no challenge
// for today to validate.
export async function saveValidation(
  userId: string,
  input: ValidationInput,
): Promise<SaveValidationResult> {
  const date = dateOnlyUTC();
  const challenge = await db.challenge.findUnique({
    where: { userId_date: { userId, date } },
    select: { id: true },
  });
  if (!challenge) return { status: "error" };

  const body = normalizeStory(input.story);
  const words = normalizeHeardWords(input.heardWords);

  await db.$transaction([
    db.challenge.update({
      where: { id: challenge.id },
      data: { state: "DONE", feeling: input.feeling, validatedAt: new Date() },
    }),
    db.journalEntry.upsert({
      where: { challengeId: challenge.id },
      create: { userId, challengeId: challenge.id, body, heardWords: words },
      update: { body, heardWords: words },
    }),
    db.dailyActivity.upsert({
      where: { userId_date: { userId, date } },
      create: { userId, date },
      update: {},
    }),
  ]);

  const rhythm = await getWeekRhythm(userId);
  return { status: "ok", rhythm, steps: countSteps(rhythm) };
}
