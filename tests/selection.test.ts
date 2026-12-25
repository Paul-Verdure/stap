import { describe, expect, it } from "vitest";

import { pickPhrase, type SelectionInput } from "@/lib/services/selection";

const day = (iso: string) => new Date(`${iso}T00:00:00Z`);

const eligible: SelectionInput["eligible"] = [
  ...Array.from({ length: 20 }, (_, i) => ({
    id: `a1-${i}`,
    level: "A1" as const,
    themeIds: [i % 2 ? "greeting" : "number"],
  })),
  ...Array.from({ length: 20 }, (_, i) => ({
    id: `a2-${i}`,
    level: "A2" as const,
    themeIds: [i % 2 ? "greeting" : "number"],
  })),
];

const base: SelectionInput = {
  userId: "user",
  level: "A2",
  frequency: "DAILY",
  eligible,
  history: [{ date: day("2026-06-01"), phraseId: "a2-1", themeIds: ["greeting"] }],
};

/** Levels picked over many users, so one lucky hash proves nothing. */
function levels(input: SelectionInput, date: string): Set<string> {
  return new Set(
    Array.from({ length: 60 }, (_, i) =>
      pickPhrase({ ...input, userId: `user-${i}` }, day(date))!.slice(0, 2),
    ),
  );
}

describe("pickPhrase", () => {
  it("is stable for a user and a day, and null without candidates", () => {
    expect(pickPhrase(base, day("2026-06-02"))).toBe(pickPhrase(base, day("2026-06-02")));
    expect(pickPhrase({ ...base, eligible: [] }, day("2026-06-02"))).toBeNull();
  });

  it("avoids recent phrases and yesterday's theme", () => {
    for (let i = 0; i < 60; i++) {
      const id = pickPhrase({ ...base, userId: `u${i}` }, day("2026-06-02"))!;
      expect(eligible.find((p) => p.id === id)!.themeIds).toEqual(["number"]);
    }
  });

  it("serves the lower level of the band after an absence", () => {
    expect(levels(base, "2026-06-03")).toEqual(new Set(["a1", "a2"]));
    expect(levels(base, "2026-06-04")).toEqual(new Set(["a1"]));
  });

  it("does not read a weekend as an absence at three a week", () => {
    const three = { ...base, frequency: "THREE_PER_WEEK" as const };
    expect(levels(three, "2026-06-04")).toEqual(new Set(["a1", "a2"]));
    expect(levels(three, "2026-06-08")).toEqual(new Set(["a1"]));
  });

  it("treats a brand-new user as new, not as away", () => {
    expect(levels({ ...base, history: [] }, "2026-06-04")).toEqual(new Set(["a1", "a2"]));
  });

  it("previews a day exactly as that day will pick it, ignoring later rows", () => {
    const preview = pickPhrase(base, day("2026-06-05"));
    const later = { date: day("2026-06-05"), phraseId: "a1-3", themeIds: ["greeting"] };
    expect(pickPhrase({ ...base, history: [later, ...base.history] }, day("2026-06-05"))).toBe(
      preview,
    );
  });
});
