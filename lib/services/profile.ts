import { LOCALES, type Locale } from "@stap/core/locales";

import { db } from "@/lib/db";
import {
  LEVELS,
  MAX_CONTEXTS,
  type DutchLevel,
  type Frequency,
} from "@/lib/onboarding";
import { resolveReminder } from "@/lib/services/rules";

/* ===========================================================================
   Profile "My setup" writes (G8). Validate defensively (never trust the
   client) and scope every write to `userId` (Prisma bypasses RLS).
=========================================================================== */

export type SetupResult = { status: "done" | "error" };

export async function updateLevel(
  userId: string,
  level: DutchLevel,
): Promise<SetupResult> {
  if (!LEVELS.includes(level)) return { status: "error" };

  await db.user.update({ where: { id: userId }, data: { level } });
  return { status: "done" };
}

export async function updateContexts(
  userId: string,
  slugs: string[],
): Promise<SetupResult> {
  if (slugs.length < 1 || slugs.length > MAX_CONTEXTS) return { status: "error" };

  // Map slugs to catalog ids (ignores any unknown slug); refuse an empty match.
  const ctx = await db.lifeContext.findMany({
    where: { slug: { in: slugs } },
    select: { id: true },
  });
  if (ctx.length === 0) return { status: "error" };

  // Reset the selection then re-create the join rows atomically.
  await db.$transaction([
    db.userLifeContext.deleteMany({ where: { userId } }),
    db.userLifeContext.createMany({
      data: ctx.map((c) => ({ userId, lifeContextId: c.id })),
    }),
  ]);
  return { status: "done" };
}

export async function updateLocale(
  userId: string,
  locale: Locale,
): Promise<SetupResult> {
  if (!(LOCALES as readonly string[]).includes(locale)) return { status: "error" };

  await db.user.update({ where: { id: userId }, data: { uiLocale: locale } });
  return { status: "done" };
}

export async function updateFrequency(
  userId: string,
  frequency: Frequency,
  reminderTime: string | null,
): Promise<SetupResult> {
  // "Own pace" forces the reminder off; otherwise only a canonical slot or null.
  const reminder = resolveReminder(frequency, reminderTime);
  if (reminder === undefined) return { status: "error" };

  await db.user.update({
    where: { id: userId },
    data: { frequency, reminderTime: reminder },
  });
  return { status: "done" };
}
