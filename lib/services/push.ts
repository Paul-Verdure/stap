import { db } from "@/lib/db";
import type { PushSubscriptionPayload } from "@/lib/push";
import { isValidTimezone } from "@/lib/timezone";

/* ===========================================================================
   Web Push subscription writes (G9). One row per endpoint (a user may have
   several devices); the row is owned by whoever last subscribed that endpoint.
=========================================================================== */

export type PushResult = { status: "done" | "error" };

/**
 * Persist a device's subscription. `timezone` comes from the same click: the
 * device that just agreed to be notified is also the best evidence of where
 * the user is, and the reminder slot is meaningless without it.
 */
export async function savePushSubscription(
  userId: string,
  sub: PushSubscriptionPayload,
  timezone?: string,
): Promise<PushResult> {
  if (!sub?.endpoint || !sub.p256dh || !sub.auth) return { status: "error" };

  await db.pushSubscription.upsert({
    where: { endpoint: sub.endpoint },
    create: {
      userId,
      endpoint: sub.endpoint,
      p256dh: sub.p256dh,
      auth: sub.auth,
    },
    update: { userId, p256dh: sub.p256dh, auth: sub.auth },
  });

  if (timezone && isValidTimezone(timezone)) {
    await db.user.update({ where: { id: userId }, data: { timezone } });
  }
  return { status: "done" };
}

export async function removePushSubscription(
  userId: string,
  endpoint: string,
): Promise<PushResult> {
  // Scoped to the user so one device cannot delete another account's row.
  await db.pushSubscription.deleteMany({ where: { endpoint, userId } });
  return { status: "done" };
}
