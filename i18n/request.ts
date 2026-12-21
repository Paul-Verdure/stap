import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";

import { formats } from "@/lib/formats";
import { routing } from "./routing";

// Per-request i18n config. Loads the matching message catalog from
// packages/core/messages/<locale>.json, shared with the native app. Falls back
// to the default locale for unknown values (e.g. a tampered URL segment).
export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested)
    ? requested
    : routing.defaultLocale;

  return {
    locale,
    messages: (await import(`../packages/core/messages/${locale}.json`)).default,
    // Shared date/time/number presets — the canonical formatter (lib/formats).
    formats,
  };
});
