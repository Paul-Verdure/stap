import { describe, expect, it } from "vitest";

import { countWeekSteps, localDay, localWeekStart } from "@stap/core/week";

const AMS = "Europe/Amsterdam";

describe("weekly progress", () => {
  it("reads the calendar day in the user's zone", () => {
    const instant = new Date("2026-06-07T22:30:00Z"); // Monday 00:30 in Amsterdam
    expect(localDay(instant, AMS)).toBe("2026-06-08");
    expect(localDay(instant, "UTC")).toBe("2026-06-07");
  });

  it("starts the week on the local Monday", () => {
    expect(localWeekStart(new Date("2026-06-07T21:59:00Z"), AMS)).toBe("2026-06-01");
    expect(localWeekStart(new Date("2026-06-07T22:00:00Z"), AMS)).toBe("2026-06-08");
  });

  it("counts only the steps validated since then", () => {
    const steps = [
      new Date("2026-06-07T21:59:00Z"), // Sunday 23:59
      new Date("2026-06-07T22:01:00Z"), // Monday 00:01
      new Date("2026-06-10T10:00:00Z"),
    ];
    expect(countWeekSteps(steps, new Date("2026-06-10T12:00:00Z"), AMS)).toBe(2);
    expect(countWeekSteps(steps, new Date("2026-06-15T12:00:00Z"), AMS)).toBe(0);
  });
});
