import { cache } from "react";

import type { RhythmDay, RhythmState } from "@/components/ui/rhythm";
import { getCurrentUser } from "@/lib/auth/user";
import {
  bandLevels,
  REPEAT_WINDOW_DAYS,
  type Level,
} from "@stap/core/challenge-config";
import { dateOnlyUTC, isoDate, lastNDatesUTC, subDaysUTC } from "@stap/core/date";
import { db } from "@/lib/db";
import type { Frequency } from "@/lib/onboarding";
import { pickPhrase, type SelectionInput } from "@/lib/services/selection";
import { localize } from "@stap/core/localize";

/* ===========================================================================
   Daily-challenge selection + weekly rhythm (G4, revised in H).
   ---------------------------------------------------------------------------
   Selection rule: eligible phrases sit in the user's LEVEL BAND (their level
   plus the one below, see bandLevels) AND share at least one of the user's
   life contexts. From that pool the day's phrase is picked deterministically
   by pickPhrase (lib/services/selection.ts), which also previews the coming
   days for the native reminders. Prisma connects as the table owner; every query is
   scoped to the user's id.

   The band replaced an "at or below" rule in phase H. That rule made the
   catalog work against itself: every phrase added at A0 diluted what a B2
   user saw, so filling the beginner levels measurably degraded the advanced
   ones (a B2 profile was being served 87% content below its level).

   The per-day Challenge row is created lazily on first read (find-or-create on
   the (userId, date) unique). State transitions (PREPARED / DONE) are written
   by the preparation + validation flows in G5; G4 only renders from state.
=========================================================================== */

const RHYTHM_DAYS = 7;

// Challenge reads include the phrase plus its life contexts (with localized
// names) so the Home card can show the "where to use it" line.
const CHALLENGE_INCLUDE = {
  phrase: {
    include: {
      lifeContexts: {
        include: {
          lifeContext: { select: { slug: true, nameEn: true, nameFr: true } },
        },
      },
    },
  },
} as const;

export type UserProfile = {
  id: string;
  displayName: string | null;
  uiLocale: "en" | "fr";
  level: Level;
  frequency: Frequency;
  contextSlugs: string[];
};

/**
 * Load the authenticated user's onboarding profile, or null.
 * Cached per render pass (React.cache) — the layout and the page both need
 * it, and it costs an auth check plus a DB read.
 */
export const getUserProfile = cache(async (): Promise<UserProfile | null> => {
  const user = await getCurrentUser();
  if (!user) return null;
  return loadUserProfile(user.id);
});

/**
 * Load a profile by user id, or null when the user has not finished
 * onboarding. Split from getUserProfile so the bearer-token API can reuse it
 * without the cookie-based session lookup.
 */
export async function loadUserProfile(userId: string): Promise<UserProfile | null> {
  const row = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      displayName: true,
      uiLocale: true,
      level: true,
      frequency: true,
      lifeContexts: { select: { lifeContext: { select: { slug: true } } } },
    },
  });
  if (!row || !row.level) return null;

  return {
    id: row.id,
    displayName: row.displayName,
    uiLocale: row.uiLocale,
    level: row.level,
    frequency: row.frequency ?? "DAILY",
    contextSlugs: row.lifeContexts.map((c) => c.lifeContext.slug),
  };
}

/** Everything the pick depends on, for any day from today on. */
async function loadSelection(profile: UserProfile): Promise<SelectionInput> {
  const { id: userId, level, contextSlugs, frequency } = profile;
  const [eligible, history] = await Promise.all([
    db.phrase.findMany({
      where: {
        level: { in: bandLevels(level) },
        ...(contextSlugs.length
          ? { lifeContexts: { some: { lifeContext: { slug: { in: contextSlugs } } } } }
          : {}),
      },
      select: { id: true, level: true, themes: { select: { themeId: true } } },
      orderBy: { id: "asc" }, // stable order for the deterministic pick
    }),
    // One row a day at most, so this many always cover the repeat window, and
    // the first one is the last day the user opened Stap however long ago.
    db.challenge.findMany({
      where: { userId, date: { lte: dateOnlyUTC() } },
      select: {
        date: true,
        phraseId: true,
        phrase: { select: { themes: { select: { themeId: true } } } },
      },
      orderBy: { date: "desc" },
      take: REPEAT_WINDOW_DAYS + 1,
    }),
  ]);
  const themeIds = (themes: { themeId: string }[]) => themes.map((t) => t.themeId);

  return {
    userId,
    level,
    frequency,
    eligible: eligible.map((p) => ({ id: p.id, level: p.level, themeIds: themeIds(p.themes) })),
    history: history.map((c) => ({
      date: c.date,
      phraseId: c.phraseId,
      themeIds: themeIds(c.phrase.themes),
    })),
  };
}

/**
 * The phrases the next `days` days would get if the user stays away until
 * then. Creates nothing: the row of a day still appears when it is opened.
 */
export async function previewUpcoming(profile: UserProfile, days: number) {
  const selection = await loadSelection(profile);
  const today = dateOnlyUTC();
  const picks = Array.from({ length: days }, (_, i) => {
    const date = subDaysUTC(today, -(i + 1));
    return { date, phraseId: pickPhrase(selection, date) };
  });

  const phrases = await db.phrase.findMany({
    where: { id: { in: picks.flatMap((p) => p.phraseId ?? []) } },
    include: CHALLENGE_INCLUDE.phrase.include,
  });
  const byId = new Map(phrases.map((p) => [p.id, p]));
  return picks.flatMap(({ date, phraseId }) => {
    const phrase = phraseId ? byId.get(phraseId) : undefined;
    return phrase ? [{ date, phrase }] : [];
  });
}

export type TodayChallenge = NonNullable<
  Awaited<ReturnType<typeof getTodayChallenge>>
>;

/**
 * The localized name of the first life context the phrase shares with the
 * user — the "where to use it" line on the challenge card. Undefined when the
 * phrase carries none of the user's contexts (only reachable for a phrase
 * surfaced outside the daily selection).
 */
export function userContextName(
  phrase: {
    lifeContexts: {
      lifeContext: { slug: string; nameEn: string; nameFr: string };
    }[];
  },
  contextSlugs: string[],
  locale: string,
): string | undefined {
  const ctx = phrase.lifeContexts.find((lc) =>
    contextSlugs.includes(lc.lifeContext.slug),
  )?.lifeContext;
  return ctx ? localize(ctx, "name", locale) : undefined;
}

/** Find-or-create today's challenge for a profile (includes the phrase). */
export async function getTodayChallenge(profile: UserProfile) {
  const date = dateOnlyUTC();
  const where = { userId_date: { userId: profile.id, date } };

  const existing = await db.challenge.findUnique({ where, include: CHALLENGE_INCLUDE });
  if (existing) return existing;

  const phraseId = pickPhrase(await loadSelection(profile), date);
  if (!phraseId) return null;

  try {
    return await db.challenge.create({
      data: { userId: profile.id, date, phraseId, state: "PENDING" },
      include: CHALLENGE_INCLUDE,
    });
  } catch {
    // Lost a creation race on the (userId, date) unique — read the winner.
    return db.challenge.findUnique({ where, include: CHALLENGE_INCLUDE });
  }
}

/**
 * Up to `limit` catalog phrases sharing a theme with the challenge phrase
 * (excluding it) — the Home vocabulary preview, the preparation key words, and
 * the distractor pool for all three games. Deterministic order.
 *
 * Neighbours are kept inside the challenge phrase's own level band. Without
 * that, a B2 challenge pulls A0 phrases into its key words and offers them as
 * game distractors, which makes every round trivially guessable and undoes the
 * band applied to the challenge itself.
 */
export async function getRelatedPhrases(phraseId: string, limit = 4) {
  const phrase = await db.phrase.findUnique({
    where: { id: phraseId },
    select: { level: true, themes: { select: { themeId: true } } },
  });
  if (!phrase) return [];

  const themeIds = phrase.themes.map((t) => t.themeId);
  if (themeIds.length === 0) return [];

  return db.phrase.findMany({
    where: {
      id: { not: phraseId },
      level: { in: bandLevels(phrase.level) },
      themes: { some: { themeId: { in: themeIds } } },
    },
    orderBy: { id: "asc" },
    take: limit,
  });
}

/** The 7-day weekly rhythm derived from challenge state (no feeling yet). */
export async function getWeekRhythm(userId: string): Promise<RhythmDay[]> {
  const days = lastNDatesUTC(RHYTHM_DAYS);
  const todayIso = isoDate(dateOnlyUTC());

  const rows = await db.challenge.findMany({
    where: { userId, date: { in: days } },
    select: { date: true, state: true, feeling: true },
  });
  const byIso = new Map(rows.map((r) => [isoDate(r.date), r]));

  return days.map((d) => {
    const iso = isoDate(d);
    const isToday = iso === todayIso;
    const row = byIso.get(iso);

    let rhythm: RhythmState = "empty";
    if (row) {
      if (row.state === "DONE") {
        rhythm =
          row.feeling === "HESITANT"
            ? "hesitant"
            : row.feeling === "MISSED"
              ? "missed"
              : "at-ease"; // AT_EASE or (defensively) no feeling
      } else if (row.state === "SKIPPED") {
        rhythm = "skip"; // "no chance today"
      } else if (row.state === "MISSED") {
        rhythm = "missed";
      } else if (!isToday) {
        rhythm = "missed"; // a past PENDING/PREPARED day left unvalidated
      }
    }

    return { state: rhythm, today: isToday };
  });
}
