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

export async function getScheduledReminderTime(): Promise<string | null> {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  for (const n of all) {
    const t = n.trigger as { type?: string; hour?: number; minute?: number };
    if (t?.type === "daily" && t.hour !== undefined && t.minute !== undefined) {
      return `${String(t.hour).padStart(2, "0")}:${String(t.minute).padStart(2, "0")}`;
    }
  }
  return null;
}

export async function cancelReminder(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}
