import { describe, expect, it } from "vitest";

import type { OnboardingPayload } from "@/lib/onboarding";
import {
  MAX_HEARD_WORDS,
  isValidOnboardingPayload,
  normalizeHeardWords,
  normalizeStory,
  resolveReminder,
  safeLocale,
} from "@/lib/services/rules";

describe("normalizeHeardWords", () => {
  it("trims and drops blanks", () => {
    expect(normalizeHeardWords(["  hallo ", "", "   ", "dank je"])).toEqual([
      "hallo",
      "dank je",
    ]);
  });

  it("keeps at most MAX_HEARD_WORDS", () => {
    const many = Array.from({ length: 30 }, (_, i) => `w${i}`);
    expect(normalizeHeardWords(many)).toHaveLength(MAX_HEARD_WORDS);
  });
});

describe("normalizeStory", () => {
  it("returns null for an empty or blank story", () => {
    expect(normalizeStory("")).toBeNull();
    expect(normalizeStory("  \n ")).toBeNull();
  });

  it("trims a real story", () => {
    expect(normalizeStory("  It went fine. ")).toBe("It went fine.");
  });
});

describe("safeLocale", () => {
  it("keeps a known locale and falls back to English otherwise", () => {
    expect(safeLocale("fr")).toBe("fr");
    expect(safeLocale("en")).toBe("en");
    expect(safeLocale("nl")).toBe("en");
    expect(safeLocale("")).toBe("en");
  });
});

describe("isValidOnboardingPayload", () => {
  const base: OnboardingPayload = {
    firstName: "Sam",
    locale: "en",
    level: "A1",
    contexts: ["cafe"],
    frequency: "DAILY",
    reminderTime: "08:00",
    timezone: "Europe/Amsterdam",
  };

  it("accepts a complete payload", () => {
    expect(isValidOnboardingPayload(base)).toBe(true);
  });

  it("refuses a blank name", () => {
    expect(isValidOnboardingPayload({ ...base, firstName: "  " })).toBe(false);
  });

  it("refuses an unknown level or frequency", () => {
    expect(
      isValidOnboardingPayload({ ...base, level: "C1" as OnboardingPayload["level"] }),
    ).toBe(false);
    expect(
      isValidOnboardingPayload({
        ...base,
        frequency: "WEEKLY" as OnboardingPayload["frequency"],
      }),
    ).toBe(false);
  });

  it("needs between 1 and 4 contexts", () => {
    expect(isValidOnboardingPayload({ ...base, contexts: [] })).toBe(false);
    expect(
      isValidOnboardingPayload({ ...base, contexts: ["a", "b", "c", "d"] }),
    ).toBe(true);
    expect(
      isValidOnboardingPayload({ ...base, contexts: ["a", "b", "c", "d", "e"] }),
    ).toBe(false);
  });
});

describe("resolveReminder", () => {
  it("forces the reminder off at own pace", () => {
    expect(resolveReminder("OWN_PACE", "08:00")).toBeNull();
  });

  it("keeps a canonical slot or null", () => {
    expect(resolveReminder("DAILY", "18:00")).toBe("18:00");
    expect(resolveReminder("THREE_PER_WEEK", null)).toBeNull();
  });

  it("refuses an off-slot time or an unknown frequency", () => {
    expect(resolveReminder("DAILY", "07:30")).toBeUndefined();
    expect(
      resolveReminder("HOURLY" as Parameters<typeof resolveReminder>[0], null),
    ).toBeUndefined();
  });
});
