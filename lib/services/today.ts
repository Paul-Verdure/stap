import type { TodayResponse } from "@stap/core/api-types";
import { isoDate } from "@stap/core/date";
import { localize } from "@stap/core/localize";

import { getTodayChallenge, loadUserProfile, userContextName } from "@/lib/challenge";
import { db } from "@/lib/db";
import { phraseAudioUrl } from "@/lib/storage/phrase-audio";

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

  const [challenge, prefs] = await Promise.all([
    getTodayChallenge(profile),
    db.user.findUnique({
      where: { id: userId },
      select: { reminderTime: true, timezone: true },
    }),
  ]);

  const loc = locale ?? profile.uiLocale;
  const phrase = challenge?.phrase;

  return {
    user: {
      name: profile.displayName,
      locale: profile.uiLocale,
      reminderTime: prefs?.reminderTime ?? null,
      timezone: prefs?.timezone ?? null,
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
