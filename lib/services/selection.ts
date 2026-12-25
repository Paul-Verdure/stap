import { bandLevels, REPEAT_WINDOW_DAYS, type Level } from "@stap/core/challenge-config";
import { hashToInt, isoDate, subDaysUTC } from "@stap/core/date";
import type { Frequency } from "@stap/core/onboarding";
import { ABSENCE_DAYS } from "@stap/core/reminders";

/* ===========================================================================
   Which phrase a user gets on a given day — pure, so it is unit-tested and so
   a future day can be previewed with exactly the rule that will serve it.
   ---------------------------------------------------------------------------
   From the eligible pool (level band × life contexts, queried by
   lib/challenge.ts), three guarded narrowings, then a deterministic pick by
   hash(userId + date):
     1. phrases not seen in the last REPEAT_WINDOW_DAYS;
     2. after an absence, the lower level of the band (ADR 0007);
     3. phrases that do not share yesterday's theme.
=========================================================================== */

export type SelectionInput = {
  userId: string;
  level: Level;
  frequency: Frequency;
  /** Candidate phrases, in a stable order. */
  eligible: { id: string; level: Level; themeIds: string[] }[];
  /** The user's past challenges, most recent first. */
  history: { date: Date; phraseId: string; themeIds: string[] }[];
};

/**
 * Narrow `pool` by `keep`, unless that would empty it.
 *
 * Every filter in the selection chain is a preference, never a constraint: the
 * user must get a challenge today even when the catalog cannot honour all of
 * them at once.
 */
function narrow<T>(pool: T[], keep: (item: T) => boolean): T[] {
  const narrowed = pool.filter(keep);
  return narrowed.length > 0 ? narrowed : pool;
}

/** The phrase id for `date`, or null when nothing is eligible. */
export function pickPhrase(input: SelectionInput, date: Date): string | null {
  const { userId, level, frequency, eligible } = input;
  if (eligible.length === 0) return null;

  const past = input.history.filter((c) => c.date < date);
  const windowStart = subDaysUTC(date, REPEAT_WINDOW_DAYS);
  const recentIds = new Set(
    past.filter((c) => c.date >= windowStart).map((c) => c.phraseId),
  );
  let pool = narrow(eligible, (p) => !recentIds.has(p.id));

  // A challenge row exists for every day Stap was opened, so the latest one
  // dates the last visit. No history at all is a new user, not an absence.
  const lastVisit = past[0]?.date;
  if (lastVisit && lastVisit <= subDaysUTC(date, ABSENCE_DAYS[frequency])) {
    const [easier] = bandLevels(level);
    pool = narrow(pool, (p) => p.level === easier);
  }

  // Theme rotation: two greetings in a row reads as a catalog that has run
  // out, even when it hasn't.
  const yesterdayIso = isoDate(subDaysUTC(date, 1));
  const yesterdayThemes = new Set(
    past.find((c) => isoDate(c.date) === yesterdayIso)?.themeIds,
  );
  pool = narrow(pool, (p) => !p.themeIds.some((id) => yesterdayThemes.has(id)));

  return pool[hashToInt(`${userId}:${isoDate(date)}`) % pool.length].id;
}
