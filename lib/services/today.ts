import type { TodayResponse, UpcomingResponse } from "@stap/core/api-types";
import { dateOnlyUTC, isoDate, subDaysUTC } from "@stap/core/date";
import { localize } from "@stap/core/localize";
import { WEEKLY_TARGET } from "@stap/core/onboarding";
import { UPCOMING_DAYS } from "@stap/core/reminders";
import { countWeekSteps } from "@stap/core/week";

import {
  getTodayChallenge,
  loadUserProfile,
  previewUpcoming,
  userContextName,
} from "@/lib/challenge";
import { db } from "@/lib/db";
import { phraseAudioUrl } from "@/lib/storage/phrase-audio";
import { DEFAULT_TIMEZONE, isValidTimezone } from "@/lib/timezone";

/**
 * Today's challenge for `userId`, shaped for the native app and localized to
 * `locale` (the profile's own UI locale when omitted). Same find-or-create as
 * the web Home, so both clients always agree on the day's phrase. Null when the
 * user has not finished onboarding (no profile to pick a phrase for).
 */
export async function getToday(
  userId: string,
  locale?: string,
): Promise<TodayResponse | null> {
  const profile = await loadUserProfile(userId);
  if (!profile) return null;

  const [challenge, prefs, recentSteps] = await Promise.all([
    getTodayChallenge(profile),
    db.user.findUnique({
      where: { id: userId },
      select: { reminderTime: true, timezone: true, notificationsEnabled: true },
    }),
    // A local week can start up to a day before its UTC one: read wide, then
    // let countWeekSteps draw the line in the user's zone.
    db.challenge.findMany({
      where: { userId, state: "DONE", date: { gte: subDaysUTC(dateOnlyUTC(), 8) } },
      select: { validatedAt: true },
    }),
  ]);

  const loc = locale ?? profile.uiLocale;
  const timezone =
    prefs && isValidTimezone(prefs.timezone) ? prefs.timezone : DEFAULT_TIMEZONE;
  const phrase = challenge?.phrase;

  return {
    user: {
      name: profile.displayName,
      locale: profile.uiLocale,
      reminderTime: prefs?.reminderTime ?? null,
      timezone: prefs?.timezone ?? null,
      frequency: profile.frequency,
      // Null means never set: on by default (ADR 0007).
      notificationsEnabled: prefs?.notificationsEnabled ?? true,
    },
    week: {
      done: countWeekSteps(
        recentSteps.flatMap((c) => c.validatedAt ?? []),
        new Date(),
        timezone,
      ),
      target: WEEKLY_TARGET[profile.frequency],
    },
    challenge:
      challenge && phrase
        ? {
            id: challenge.id,
            date: isoDate(challenge.date),
            state: challenge.state,
            phrase: {
              slug: phrase.slug,
              nl: phrase.textNl,
              ipa: phrase.ipa,
              phonetic: localize(phrase, "phonetic", loc),
              meaning: localize(phrase, "meaning", loc),
              situation: localize(phrase, "situation", loc),
              tips: localize(phrase, "tips", loc),
              context: userContextName(phrase, profile.contextSlugs, loc) ?? null,
              audioUrl: phraseAudioUrl(phrase.audioUrl),
              reply: phrase.replyNl
                ? {
                    nl: phrase.replyNl,
                    meaning: localize(phrase, "replyMeaning", loc),
                    audioUrl: phraseAudioUrl(phrase.replyAudioUrl),
                  }
                : null,
            },
          }
        : null,
  };
}

/**
 * The phrases of the coming days, localized, for the native app's scheduled
 * reminders. Null when the user has not finished onboarding.
 */
export async function getUpcoming(userId: string): Promise<UpcomingResponse | null> {
  const profile = await loadUserProfile(userId);
  if (!profile) return null;
  const days = await previewUpcoming(profile, UPCOMING_DAYS);
  return {
    days: days.map(({ date, phrase }) => ({
      date: isoDate(date),
      nl: phrase.textNl,
      context: userContextName(phrase, profile.contextSlugs, profile.uiLocale) ?? null,
    })),
  };
}
