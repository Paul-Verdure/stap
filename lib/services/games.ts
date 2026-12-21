import { dateOnlyUTC } from "@stap/core/date";

import { db } from "@/lib/db";
import { GAME_IDS, type GameId } from "@/lib/games";

/* ===========================================================================
   Played-state write (G9). The day is computed here, never by the client, and
   the row is idempotent (unique on user/date/game). Returns false for an
   unknown game id.
=========================================================================== */

export async function markGamePlayed(
  userId: string,
  gameId: GameId,
): Promise<boolean> {
  if (!GAME_IDS.includes(gameId)) return false;

  const date = dateOnlyUTC();
  await db.gamePlay.upsert({
    where: { userId_date_gameId: { userId, date, gameId } },
    create: { userId, date, gameId },
    update: {},
  });
  return true;
}
