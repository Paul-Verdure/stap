/* ===========================================================================
   UI locales — the single list both clients agree on.
   ---------------------------------------------------------------------------
   English (default) and French. Dutch is the *learning target*, never a UI
   language, so it is intentionally absent. The web's next-intl routing and the
   native app both read this list; adding a locale starts here (and, per
   ADR 0001, in localize.ts and the schema).
=========================================================================== */

export const LOCALES = ["en", "fr"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
