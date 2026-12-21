import { DEFAULT_LOCALE, LOCALES } from "@stap/core/locales";
import { defineRouting } from "next-intl/routing";

/** next-intl's own cookie name, spelled out so proxy.ts can look for it. */
export const LOCALE_COOKIE = "NEXT_LOCALE";

// UI locales come from @stap/core so the native app shares the same list.
export const routing = defineRouting({
  locales: LOCALES,
  defaultLocale: DEFAULT_LOCALE,
  // Always prefix the URL with the locale (/en, /fr). "/" redirects to the
  // locale the proxy resolves.
  localePrefix: "always",
  // Kept on for the NEXT_LOCALE cookie, which is how a chosen language
  // persists. The Accept-Language half of it is neutralized in proxy.ts: the
  // front door opens in English until someone has actually chosen.
  localeDetection: true,
  localeCookie: { name: LOCALE_COOKIE },
});

export type Locale = (typeof routing.locales)[number];
