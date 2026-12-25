import type { Frequency } from "@stap/core/onboarding";
import * as Notifications from "expo-notifications";

// The whole point of going native: the daily reminder is a LOCAL notification
// the OS fires on its own — no server, no cron, no Web Push subscription that
// iOS may silently drop. The web app's `reminderTime` ("HH:mm", local wall
// clock) maps directly onto a DAILY trigger in the device's own timezone.

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function ensurePermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowSound: true, allowBadge: false },
  });
  return asked.granted;
}

/** Replace any scheduled reminder with one daily at `time` ("HH:mm"). */
export async function scheduleDailyReminder(
  time: string,
  content: { title: string; body: string },
): Promise<void> {
  const [hour, minute] = time.split(":").map(Number);
  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.scheduleNotificationAsync({
    content,
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
    },
  });
}

// Monday, Wednesday, Friday in expo-notifications' numbering (1 = Sunday):
// the same days lib/reminders.ts serves THREE_PER_WEEK on the web.
const THREE_PER_WEEK_DAYS = [2, 4, 6];

/**
 * Replace any scheduled reminder with the one the frequency asks for (ADR
 * 0007): every day, or Monday / Wednesday / Friday. "Own pace" gets none.
 * The core-loop session replaces this with 7-day DATE scheduling.
 */
export async function scheduleReminder(
  frequency: Frequency,
  time: string,
  content: { title: string; body: string },
): Promise<void> {
  if (frequency === "DAILY") return scheduleDailyReminder(time, content);
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (frequency !== "THREE_PER_WEEK") return;
  const [hour, minute] = time.split(":").map(Number);
  for (const weekday of THREE_PER_WEEK_DAYS) {
    await Notifications.scheduleNotificationAsync({
      content,
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday,
        hour,
        minute,
      },
    });
  }
}

/** The OS permission as it stands, without asking. */
export async function hasPermission(): Promise<boolean> {
  return (await Notifications.getPermissionsAsync()).granted;
}

/** Prototype helper: prove delivery without waiting for the real slot. */
export async function scheduleTestReminder(
  seconds: number,
  content: { title: string; body: string },
): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    content,
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds,
    },
  });
}

export type ScheduledReminder = { time: string; weekly: boolean };

/**
 * The repeating reminder currently armed, if any. iOS reports both DAILY and
 * WEEKLY triggers back as "calendar" triggers whose date components carry the
 * hour and minute (plus a weekday for weekly ones); other platforms report the
 * input types as given.
 */
export async function getScheduledReminder(): Promise<ScheduledReminder | null> {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  for (const n of all) {
    const t = n.trigger as {
      type?: string;
      hour?: number;
      minute?: number;
      weekday?: number;
      dateComponents?: { hour?: number; minute?: number; weekday?: number };
    } | null;
    if (!t) continue;
    const parts =
      t.type === "calendar" ? t.dateComponents : t.type === "daily" || t.type === "weekly" ? t : undefined;
    if (parts?.hour === undefined || parts.minute === undefined) continue;
    return {
      time: `${String(parts.hour).padStart(2, "0")}:${String(parts.minute).padStart(2, "0")}`,
      weekly: parts.weekday !== undefined,
    };
  }
  return null;
}

export async function cancelReminder(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}
