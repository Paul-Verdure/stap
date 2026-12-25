import type { ProfileResponse } from "@stap/core/api-types";
import * as Notifications from "expo-notifications";

import { cancelReminder, ensurePermission, hasPermission, scheduleReminder } from "./reminder";

/* ===========================================================================
   The one place account code touches scheduled notifications.
   ---------------------------------------------------------------------------
   The Profile and the sign-out path go through here and never call
   lib/reminder.ts themselves, so replacing the scheduling (repeating triggers
   today, a 7-day window next) changes this file only.
=========================================================================== */

/** `askable`: the OS prompt can still be shown. `denied`: only Settings can undo it. */
export type PermissionState = "granted" | "askable" | "denied";

export async function getPermission(): Promise<PermissionState> {
  const { granted, canAskAgain } = await Notifications.getPermissionsAsync();
  return granted ? "granted" : canAskAgain ? "askable" : "denied";
}

export async function askPermission(): Promise<PermissionState> {
  await ensurePermission();
  return getPermission();
}

// Scheduling is "cancel all, then add": two runs overlapping would leave
// duplicates, and a schedule finishing after a sign-out would outlive the
// account. Everything runs in call order instead.
let queue: Promise<unknown> = Promise.resolve();
function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
}

type ReminderSettings = Pick<
  ProfileResponse,
  "frequency" | "reminderTime" | "notificationsEnabled"
>;

/** Make the scheduled notifications match the settings and the OS permission. */
export function syncReminder(
  { frequency, reminderTime, notificationsEnabled }: ReminderSettings,
  content: { title: string; body: string },
): Promise<void> {
  return enqueue(async () => {
    if (!notificationsEnabled || !frequency || !reminderTime || !(await hasPermission())) {
      return cancelReminder();
    }
    return scheduleReminder(frequency, reminderTime, content);
  });
}

/** Sign-out and deletion: nothing scheduled or still on the lock screen. */
export function clearReminders(): Promise<void> {
  return enqueue(async () => {
    await cancelReminder();
    await Notifications.dismissAllNotificationsAsync();
  });
}
