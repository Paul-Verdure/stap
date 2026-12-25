import { afterAll, beforeEach, describe, expect, it } from "vitest";

import {
  planReminders,
  UPCOMING_DAYS,
  type PlannedReminder,
  type ReminderPlanInput,
} from "@stap/core/reminders";

/* The schedule the native app arms on every open (ADR 0007). Times are the
   device's wall clock, so each test pins the zone through TZ. */

const initialTz = process.env.TZ;
beforeEach(() => {
  process.env.TZ = "Europe/Amsterdam";
});
afterAll(() => {
  if (initialTz === undefined) delete process.env.TZ;
  else process.env.TZ = initialTz;
});

const PHRASE = { nl: "Hallo!", context: "Shops" };

/** Phrase of every UTC day: "nl 2026-06-02". */
function upcomingFrom(now: Date): ReminderPlanInput["upcoming"] {
  const days: Record<string, { nl: string; context: null }> = {};
  for (let i = 1; i <= UPCOMING_DAYS; i++) {
    const day = new Date(now.getTime() + i * 86_400_000).toISOString().slice(0, 10);
    days[day] = { nl: `nl ${day}`, context: null };
  }
  return days;
}

function plan(
  now: Date,
  settings: Partial<ReminderPlanInput["settings"]> = {},
  state?: NonNullable<ReminderPlanInput["today"]>["state"],
): PlannedReminder[] {
  return planReminders({
    now,
    settings: { enabled: true, frequency: "DAILY", reminderTime: "12:00", ...settings },
    today: { date: now.toISOString().slice(0, 10), state: state ?? "PENDING", phrase: PHRASE },
    upcoming: upcomingFrom(now),
  });
}

/** "kind MM-DD HH:mm" in local time. */
function show(reminders: PlannedReminder[]): string[] {
  const two = (n: number) => String(n).padStart(2, "0");
  return reminders.map(
    ({ kind, at }) =>
      `${kind} ${two(at.getMonth() + 1)}-${two(at.getDate())} ${two(at.getHours())}:${two(at.getMinutes())}`,
  );
}

// 2026-06-01 is a Monday.
const mondayMorning = () => new Date(2026, 5, 1, 9, 0);

describe("planReminders — DAILY", () => {
  it("arms three days, one comeback, then four weekly nudges", () => {
    expect(show(plan(mondayMorning()))).toEqual([
      "daily 06-01 12:00",
      "followUp 06-01 20:00",
      "daily 06-02 12:00",
      "followUp 06-02 20:00",
      "daily 06-03 12:00",
      "followUp 06-03 20:00",
      "comeback 06-04 12:00",
      "weekly 06-11 12:00",
      "weekly 06-18 12:00",
      "weekly 06-25 12:00",
      "weekly 07-02 12:00",
    ]);
  });

  it("drops today's slot once it has passed, and keeps the evening one", () => {
    const reminders = show(plan(new Date(2026, 5, 1, 12, 0)));
    expect(reminders.slice(0, 2)).toEqual(["followUp 06-01 20:00", "daily 06-02 12:00"]);
  });

  it("arms nothing for today after 20:00", () => {
    expect(show(plan(new Date(2026, 5, 1, 21, 0)))[0]).toBe("daily 06-02 12:00");
  });

  it("cancels only the evening follow-up once prepared", () => {
    expect(show(plan(mondayMorning(), {}, "PREPARED")).slice(0, 2)).toEqual([
      "prepared 06-01 12:00",
      "daily 06-02 12:00",
    ]);
  });

  it.each(["DONE", "SKIPPED"] as const)("leaves today alone when %s", (state) => {
    expect(show(plan(mondayMorning(), {}, state))[0]).toBe("daily 06-02 12:00");
  });

  it("carries the phrase each day will serve", () => {
    const phrases = plan(mondayMorning()).map((r) => r.phrase?.nl);
    expect(phrases.slice(0, 3)).toEqual(["Hallo!", "Hallo!", "nl 2026-06-02"]);
    expect(phrases.at(-1)).toBe("nl 2026-07-02");
  });

  it("names no phrase it was not given", () => {
    const now = mondayMorning();
    const reminders = planReminders({
      now,
      settings: { enabled: true, frequency: "DAILY", reminderTime: "12:00" },
      today: { date: "2026-05-31", state: "DONE", phrase: PHRASE },
      upcoming: {},
    });
    // Yesterday's challenge neither lends its phrase nor closes today.
    expect(show(reminders)[0]).toBe("daily 06-01 12:00");
    expect(reminders.every((r) => r.phrase === null)).toBe(true);
  });
});

describe("planReminders — other cadences", () => {
  it("THREE_PER_WEEK: Mon / Wed / Fri for a week, and no weekend absence", () => {
    // Opened on a Friday, step done.
    const friday = new Date(2026, 5, 5, 9, 0);
    const settings = { frequency: "THREE_PER_WEEK", reminderTime: "18:00" } as const;
    expect(show(plan(friday, settings, "DONE"))).toEqual([
      "daily 06-08 18:00",
      "followUp 06-08 20:00",
      "daily 06-10 18:00",
      "followUp 06-10 20:00",
      "comeback 06-12 18:00",
      "weekly 06-19 18:00",
      "weekly 06-26 18:00",
      "weekly 07-03 18:00",
      "weekly 07-10 18:00",
    ]);
  });

  it("THREE_PER_WEEK: nothing today on an off day", () => {
    const settings = { frequency: "THREE_PER_WEEK", reminderTime: "18:00" } as const;
    expect(show(plan(new Date(2026, 5, 2, 9, 0), settings))[0]).toBe("daily 06-03 18:00");
  });

  it("OWN_PACE gets the weekly nudge only", () => {
    const settings = { frequency: "OWN_PACE", reminderTime: null } as const;
    expect(show(plan(mondayMorning(), settings))).toEqual([
      "weekly 06-08 12:00",
      "weekly 06-15 12:00",
      "weekly 06-22 12:00",
      "weekly 06-29 12:00",
    ]);
  });

  it("arms nothing when notifications or the daily slot are off", () => {
    expect(plan(mondayMorning(), { enabled: false })).toEqual([]);
    expect(plan(mondayMorning(), { reminderTime: null })).toEqual([]);
  });

  it("never sends more than two a day", () => {
    for (const frequency of ["DAILY", "THREE_PER_WEEK", "OWN_PACE"] as const) {
      for (let day = 1; day <= 7; day++) {
        const perDay = new Map<string, number>();
        for (const { at } of plan(new Date(2026, 5, day, 0, 5), { frequency })) {
          perDay.set(at.toDateString(), (perDay.get(at.toDateString()) ?? 0) + 1);
        }
        expect(Math.max(...perDay.values())).toBeLessThanOrEqual(2);
      }
    }
  });
});

describe("planReminders — clocks and zones", () => {
  it("keeps the wall-clock time across both DST changes", () => {
    // Clocks go forward on 2027-03-28 and back on 2026-10-25.
    const spring = plan(new Date(2027, 2, 27, 13, 0)).filter((r) => r.kind === "daily");
    expect(show(spring)).toEqual(["daily 03-28 12:00", "daily 03-29 12:00"]);
    expect(spring[0].at.toISOString()).toBe("2027-03-28T10:00:00.000Z");

    const autumn = plan(new Date(2026, 9, 24, 13, 0)).filter((r) => r.kind === "daily");
    expect(show(autumn)).toEqual(["daily 10-25 12:00", "daily 10-26 12:00"]);
    expect(autumn[0].at.toISOString()).toBe("2026-10-25T11:00:00.000Z");
  });

  it("west of UTC, a step done today silences the evening although the UTC day changed", () => {
    process.env.TZ = "America/Los_Angeles";
    const done = plan(new Date(2026, 5, 1, 9, 0), { reminderTime: "18:00" }, "DONE");
    expect(show(done)[0]).toBe("daily 06-02 18:00");
    // 18:00 there is already the next UTC day: name the phrase served then.
    const pending = plan(new Date(2026, 5, 1, 9, 0), { reminderTime: "18:00" });
    expect(pending[0].phrase?.nl).toBe("nl 2026-06-02");
  });

  it("east of UTC, a done challenge still being served at 08:00 is not nagged about", () => {
    process.env.TZ = "Asia/Tokyo";
    // Monday 20:00 in Tokyo; Tuesday 08:00 is still Monday in UTC.
    const reminders = plan(new Date(2026, 5, 1, 19, 0), { reminderTime: "08:00" }, "DONE");
    expect(show(reminders)[0]).toBe("followUp 06-02 20:00");
  });
});
