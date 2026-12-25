import type { ChallengeState } from "./api-types";
import { isoDate } from "./date";
import type { Frequency } from "./onboarding";

/* ===========================================================================
   Reminder rules (ADR 0007) — pure, shared by the server and the native app.
   ---------------------------------------------------------------------------
   `planReminders` decides every local notification to arm from one app open.
   It is recomputed from scratch on each open and after each state change, so
   "day N" always counts from the last time the user was in the app: nothing
   has to detect an absence, it is what is left scheduled when nobody opens.

   Times are the DEVICE's wall clock, built with local Date fields so DST is
   the runtime's job. The challenge, on the other hand, is keyed by UTC day
   (see date.ts): the phrase of a notification is the one the server serves at
   the instant it fires, hence the lookup by the UTC day of `at`.
=========================================================================== */

/** ISO weekdays a THREE_PER_WEEK user is reminded on: Mon / Wed / Fri. */
const THREE_PER_WEEK_DAYS = [1, 3, 5];

/**
 * Does this cadence owe a reminder on this ISO weekday (1 = Monday)?
 * OWN_PACE never does — it has no rhythm to be behind on.
 */
export function isCadenceDue(frequency: Frequency, isoWeekday: number): boolean {
  if (frequency === "DAILY") return true;
  if (frequency === "THREE_PER_WEEK") return THREE_PER_WEEK_DAYS.includes(isoWeekday);
  return false;
}

/**
 * Days without opening the app after which the user counts as away: regular
 * reminders stop, a comeback one is sent, and the next challenge is easier.
 *
 * DAILY is the ADR's D+3. Three calendar days would make every Friday-to-Monday
 * gap of a THREE_PER_WEEK user an absence, so theirs is a full week: the same
 * three reminders, at their pace. OWN_PACE is only expected weekly, so it takes
 * two missed weeks.
 */
export const ABSENCE_DAYS: Record<Frequency, number> = {
  DAILY: 3,
  THREE_PER_WEEK: 7,
  OWN_PACE: 14,
};

/** Weekly nudges sent after the comeback, before going quiet. */
export const WEEKLY_NUDGES = 4;

/** Local time of the evening follow-up. */
export const FOLLOW_UP_TIME = "20:00";

/** When a nudge goes out for someone with no daily slot (OWN_PACE). */
const DEFAULT_NUDGE_TIME = "12:00";

/**
 * Days ahead the server must know the phrase of: the last nudge (a week's
 * absence plus four weeks), plus one because the UTC day can run ahead.
 */
export const UPCOMING_DAYS = ABSENCE_DAYS.THREE_PER_WEEK + WEEKLY_NUDGES * 7 + 1;

export type ReminderSettings = {
  /** The account's notification preference (the OS permission is separate). */
  enabled: boolean;
  frequency: Frequency;
  /** Local "HH:mm", or null when the daily reminder is off. */
  reminderTime: string | null;
};

export type ReminderPhrase = { nl: string; context: string | null };

export type ReminderKind =
  /** The day's reminder, at the chosen slot. */
  | "daily"
  /** Same slot, but the user already prepared: only saying it is left. */
  | "prepared"
  /** Around 20:00, when the day's challenge was not even prepared. */
  | "followUp"
  /** The single one that follows an absence. */
  | "comeback"
  /** Once a week after that; the only kind OWN_PACE gets. */
  | "weekly";

export type PlannedReminder = {
  kind: ReminderKind;
  at: Date;
  /** Null when the server has not said which phrase that day gets. */
  phrase: ReminderPhrase | null;
};

export type ReminderPlanInput = {
  now: Date;
  settings: ReminderSettings;
  /** The challenge last read from the server; ignored if it is a past day's. */
  today: { date: string; state: ChallengeState; phrase: ReminderPhrase } | null;
  /** Phrases of the coming days, by UTC day key. */
  upcoming: Readonly<Record<string, ReminderPhrase>>;
};

/** `time` ("HH:mm") on the local calendar day `offset` days after `now`. */
function localAt(now: Date, offset: number, time: string): Date {
  const [hour, minute] = time.split(":").map(Number);
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, hour, minute);
}

/** Every reminder to arm now, soonest first. Never more than two a day. */
export function planReminders({
  now,
  settings,
  today,
  upcoming,
}: ReminderPlanInput): PlannedReminder[] {
  const { enabled, frequency, reminderTime } = settings;
  // A cadence without a slot is a user who turned the daily reminder off.
  if (!enabled || (frequency !== "OWN_PACE" && !reminderTime)) return [];

  const current = today && today.date === isoDate(now) ? today : null;
  const plan: PlannedReminder[] = [];

  const add = (kind: ReminderKind, at: Date) => {
    if (at <= now) return;
    const day = isoDate(at);
    plan.push({
      kind,
      at,
      phrase: (current?.date === day ? current.phrase : upcoming[day]) ?? null,
    });
  };

  if (frequency !== "OWN_PACE" && reminderTime) {
    for (let offset = 0; offset < ABSENCE_DAYS[frequency]; offset++) {
      const at = localAt(now, offset, reminderTime);
      if (!isCadenceDue(frequency, at.getDay() || 7)) continue;

      // The state applies to the user's own today, and to whatever fires while
      // the same UTC day is still being served (early mornings east of UTC).
      const stateAt = (when: Date) =>
        current && (offset === 0 || isoDate(when) === current.date) ? current.state : "PENDING";
      const isClosed = (state: ChallengeState) => state !== "PENDING" && state !== "PREPARED";

      const state = stateAt(at);
      if (!isClosed(state)) add(state === "PREPARED" ? "prepared" : "daily", at);

      const evening = localAt(now, offset, FOLLOW_UP_TIME);
      if (evening > at && stateAt(evening) === "PENDING") add("followUp", evening);
    }
    add("comeback", localAt(now, ABSENCE_DAYS[frequency], reminderTime));
  }

  const firstNudge = frequency === "OWN_PACE" ? 0 : ABSENCE_DAYS[frequency];
  for (let week = 1; week <= WEEKLY_NUDGES; week++) {
    add("weekly", localAt(now, firstNudge + week * 7, reminderTime ?? DEFAULT_NUDGE_TIME));
  }
  return plan;
}
