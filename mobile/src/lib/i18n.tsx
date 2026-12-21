import { DEFAULT_LOCALE, LOCALES, type Locale } from "@stap/core/locales";
import en from "@stap/core/messages/en.json";
import fr from "@stap/core/messages/fr.json";
import { useQuery } from "@tanstack/react-query";
import { getCalendars, getLocales } from "expo-localization";
import type { ReactNode } from "react";
import { IntlProvider } from "use-intl";

import { useSession } from "./auth";
import { useOnboarding } from "./onboarding";
import { todayQuery } from "./queries";

/* ===========================================================================
   UI language: the web's ICU catalogs (@stap/core/messages), read by use-intl,
   the framework-free core of next-intl. Native-only strings live under the
   `Native` namespace of the same files.

   Which locale: the account's `uiLocale` once signed in (carried by
   /api/v1/today as `user.locale`); before that, the language picked on the
   onboarding's first screen, else the device language, else English.
=========================================================================== */

const MESSAGES = { en, fr } satisfies Record<Locale, typeof en>;

declare module "use-intl" {
  interface AppConfig {
    Locale: Locale;
    Messages: typeof en;
  }
}

function isLocale(value: string | null | undefined): value is Locale {
  return LOCALES.includes(value as Locale);
}

/** The first device language Stap supports, else English. */
export function deviceLocale(): Locale {
  const match = getLocales().find((l) => isLocale(l.languageCode));
  return (match?.languageCode as Locale | undefined) ?? DEFAULT_LOCALE;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const { session } = useSession();
  // Shares the Today screen's cache entry: no extra request.
  const { data: accountLocale } = useQuery({
    ...todayQuery(),
    enabled: !!session,
    select: (today) => today.user.locale,
  });
  const { draft } = useOnboarding();
  const locale =
    session && isLocale(accountLocale) ? accountLocale : (draft.locale ?? deviceLocale());
  const timeZone = getCalendars()[0]?.timeZone ?? undefined;

  return (
    <IntlProvider locale={locale} messages={MESSAGES[locale]} timeZone={timeZone}>
      {children}
    </IntlProvider>
  );
}
