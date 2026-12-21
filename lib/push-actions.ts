"use server";

import { getCurrentUser } from "@/lib/auth/user";
import type { PushSubscriptionPayload } from "@/lib/push";
import * as push from "@/lib/services/push";
import type { PushResult } from "@/lib/services/push";

export type { PushResult } from "@/lib/services/push";

/* ===========================================================================
   Push subscription writes (G9) — thin wrappers over lib/services/push.
   ---------------------------------------------------------------------------
   Called by the Notifications toggle after the browser subscribe/unsubscribe.
=========================================================================== */

export async function savePushSubscription(
  sub: PushSubscriptionPayload,
  timezone?: string,
): Promise<PushResult> {
  const user = await getCurrentUser();
  if (!user) return { status: "error" };
  return push.savePushSubscription(user.id, sub, timezone);
}

export async function removePushSubscription(
  endpoint: string,
): Promise<PushResult> {
  const user = await getCurrentUser();
  if (!user) return { status: "error" };
  return push.removePushSubscription(user.id, endpoint);
}
