"use server";

import { revalidatePath } from "next/cache";

import { getCurrentUser } from "@/lib/auth/user";
import type { GameId } from "@/lib/games";
import * as games from "@/lib/services/games";

/* ===========================================================================
   Played-state write (G9) — thin wrapper over lib/services/games.
   ---------------------------------------------------------------------------
   Called from the game client components the moment a game completes. The
   games hub is revalidated so the "already played" pill is present when the
   user navigates back.
=========================================================================== */

export async function markGamePlayed(gameId: GameId): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;

  if (!(await games.markGamePlayed(user.id, gameId))) return;

  // Refresh the hub so the pill shows on return (both locales).
  revalidatePath("/[locale]/games", "page");
}
