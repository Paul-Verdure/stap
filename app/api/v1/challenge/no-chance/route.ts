import { requireTodaysChallenge, todayResponse } from "@/lib/api/challenge";
import { ChallengeBody } from "@/lib/api/challenge-schema";
import { apiRoute, parseBody } from "@/lib/api/http";
import { markNoChance } from "@/lib/services/challenge";

// POST /api/v1/challenge/no-chance — "no chance today": a non-attempt, not a
// step and not a failure.
export const POST = apiRoute(async (request, user) => {
  const { challengeId } = await parseBody(request, ChallengeBody);
  await requireTodaysChallenge(user.id, challengeId);
  await markNoChance(user.id);
  return todayResponse(user.id);
});
