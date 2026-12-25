import { describe, expect, it } from "vitest";

import { ProfileUpdateBody } from "@/lib/api/profile-schema";

const ok = (body: unknown) => ProfileUpdateBody.safeParse(body).success;

describe("ProfileUpdateBody", () => {
  it("accepts one setting at a time", () => {
    expect(ok({ locale: "fr" })).toBe(true);
    expect(ok({ level: "B1" })).toBe(true);
    expect(ok({ contexts: ["work"] })).toBe(true);
    expect(ok({ frequency: "DAILY", reminderTime: "08:00" })).toBe(true);
    expect(ok({ notificationsEnabled: false })).toBe(true);
  });

  it("refuses an empty body and unknown fields", () => {
    expect(ok({})).toBe(false);
    expect(ok(null)).toBe(false);
    expect(ok({ level: "A1", email: "someone@example.com" })).toBe(false);
    expect(ok({ userId: "x" })).toBe(false);
  });

  it("refuses values the onboarding would refuse", () => {
    expect(ok({ locale: "nl" })).toBe(false);
    expect(ok({ level: "C1" })).toBe(false);
    expect(ok({ contexts: [] })).toBe(false);
    expect(ok({ contexts: ["a", "b", "c", "d", "e"] })).toBe(false);
    expect(ok({ frequency: "DAILY", reminderTime: "09:30" })).toBe(false);
  });

  it("takes frequency and reminder time together only", () => {
    expect(ok({ frequency: "DAILY" })).toBe(false);
    expect(ok({ reminderTime: "08:00" })).toBe(false);
    expect(ok({ frequency: "DAILY", reminderTime: null })).toBe(true);
  });

  it("refuses a reminder with OWN_PACE (ADR 0007)", () => {
    expect(ok({ frequency: "OWN_PACE", reminderTime: "18:00" })).toBe(false);
    expect(ok({ frequency: "OWN_PACE", reminderTime: null })).toBe(true);
  });
});
