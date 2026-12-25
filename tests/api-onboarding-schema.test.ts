import type { OnboardingRequest } from "@stap/core/api-types";
import { describe, expect, it } from "vitest";

import { MAX_DISPLAY_NAME, OnboardingBody } from "@/lib/api/onboarding-schema";

const valid: OnboardingRequest = {
  displayName: "Sofie",
  locale: "en",
  level: "A1",
  contexts: ["work", "shops"],
  frequency: "DAILY",
  reminderTime: "12:00",
  timezone: "Europe/Amsterdam",
  notificationsEnabled: true,
};

const parse = (patch: Record<string, unknown>) =>
  OnboardingBody.safeParse({ ...valid, ...patch });

describe("OnboardingBody", () => {
  it("accepts a complete body and trims the name", () => {
    const result = parse({ displayName: "  Sofie " });
    expect(result.success).toBe(true);
    expect(result.data?.displayName).toBe("Sofie");
  });

  it("refuses a blank or overlong name", () => {
    expect(parse({ displayName: "   " }).success).toBe(false);
    expect(parse({ displayName: "x".repeat(MAX_DISPLAY_NAME + 1) }).success).toBe(false);
  });

  it("refuses an unknown locale, level or frequency", () => {
    expect(parse({ locale: "nl" }).success).toBe(false);
    expect(parse({ level: "C1" }).success).toBe(false);
    expect(parse({ frequency: "WEEKLY" }).success).toBe(false);
  });

  it("takes 1 to 4 distinct contexts", () => {
    expect(parse({ contexts: [] }).success).toBe(false);
    expect(parse({ contexts: ["a", "b", "c", "d"] }).success).toBe(true);
    expect(parse({ contexts: ["a", "b", "c", "d", "e"] }).success).toBe(false);
    expect(parse({ contexts: ["work", "work"] }).success).toBe(false);
  });

  it("only takes a known reminder slot, or null", () => {
    expect(parse({ reminderTime: null }).success).toBe(true);
    expect(parse({ reminderTime: "08:00" }).success).toBe(true);
    expect(parse({ reminderTime: "09:30" }).success).toBe(false);
    expect(parse({ reminderTime: undefined }).success).toBe(false);
  });

  it("refuses a reminder with OWN_PACE (ADR 0007)", () => {
    expect(parse({ frequency: "OWN_PACE", reminderTime: "18:00" }).success).toBe(false);
    expect(parse({ frequency: "OWN_PACE", reminderTime: null }).success).toBe(true);
  });

  it("requires a timezone and the notification answer", () => {
    expect(parse({ timezone: "" }).success).toBe(false);
    expect(parse({ notificationsEnabled: undefined }).success).toBe(false);
    expect(parse({ notificationsEnabled: "yes" }).success).toBe(false);
    expect(parse({ notificationsEnabled: false }).success).toBe(true);
  });

  it("refuses something that is not an object", () => {
    expect(OnboardingBody.safeParse(null).success).toBe(false);
    expect(OnboardingBody.safeParse("Sofie").success).toBe(false);
  });
});
