import type { Locale } from "@stap/core/locales";
import en from "@stap/core/messages/en.json";
import fr from "@stap/core/messages/fr.json";

/** The ICU catalogs, for the provider and for text built outside React. */
export const MESSAGES = { en, fr } satisfies Record<Locale, typeof en>;
