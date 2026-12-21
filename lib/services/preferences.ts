import { db } from "@/lib/db";
import { isValidTimezone } from "@/lib/timezone";

/* ===========================================================================
   Preference writes (G9): the Notifications and Sound toggles, and the
   self-healing timezone. Every write is scoped to `userId`.
=========================================================================== */

export type PreferenceKey = "notifications" | "sound";
export type PreferenceResult = { status: "done" | "error" };

export async function updatePreference(
  userId: string,
  key: PreferenceKey,
  value: boolean,
): Promise<PreferenceResult> {
  const data =
    key === "notifications"
      ? { notificationsEnabled: value }
      : key === "sound"
        ? { soundEnabled: value }
        : null;
  if (!data) return { status: "error" };

  await db.user.update({ where: { id: userId }, data });
  return { status: "done" };
}

/**
 * Record the device's timezone when it no longer matches what is stored — for
 * a user who moves or whose zone was only ever the default. The caller
 * compares first, so the common case costs nothing.
 */
export async function syncTimezone(
  userId: string,
  timezone: string,
): Promise<PreferenceResult> {
  if (!isValidTimezone(timezone)) return { status: "error" };

  await db.user.update({ where: { id: userId }, data: { timezone } });
  return { status: "done" };
}
