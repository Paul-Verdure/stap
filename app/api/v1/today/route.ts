import { NextResponse } from "next/server";

import { getBearerUser } from "@/lib/auth/bearer";
import { getTodayChallenge, loadUserProfile, userContextName } from "@/lib/challenge";
import { db } from "@/lib/db";
import { localize } from "@/lib/localize";
import { phraseAudioUrl } from "@/lib/storage/phrase-audio";

// Native-app read of today's challenge (Expo prototype). Same find-or-create
// as the web Home, so both clients always agree on the day's phrase. The proxy
// matcher excludes /api: authentication is the bearer token, nothing else.
export async function GET(request: Request) {
  const user = await getBearerUser(request);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const profile = await loadUserProfile(user.id);
  if (!profile) return NextResponse.json({ error: "not_onboarded" }, { status: 409 });

  const [challenge, prefs] = await Promise.all([
    getTodayChallenge(profile),
    db.user.findUnique({
      where: { id: user.id },
      select: { reminderTime: true, timezone: true },
    }),
  ]);

  const locale = new URL(request.url).searchParams.get("locale") ?? profile.uiLocale;
  const phrase = challenge?.phrase;

  return NextResponse.json({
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
            date: challenge.date.toISOString().slice(0, 10),
            state: challenge.state,
            phrase: {
              slug: phrase.slug,
              nl: phrase.textNl,
              ipa: phrase.ipa,
              phonetic: localize(phrase, "phonetic", locale),
              meaning: localize(phrase, "meaning", locale),
              situation: localize(phrase, "situation", locale),
              tips: localize(phrase, "tips", locale),
              context: userContextName(phrase, profile.contextSlugs, locale) ?? null,
              audioUrl: phraseAudioUrl(phrase.audioUrl),
              reply: phrase.replyNl
                ? {
                    nl: phrase.replyNl,
                    meaning: localize(phrase, "replyMeaning", locale),
                    audioUrl: phraseAudioUrl(phrase.replyAudioUrl),
                  }
                : null,
            },
          }
        : null,
  });
}
