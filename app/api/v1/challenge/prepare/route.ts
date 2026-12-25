import { requireTodaysChallenge, todayResponse } from "@/lib/api/challenge";
import { ChallengeBody } from "@/lib/api/challenge-schema";
import { apiRoute, parseBody } from "@/lib/api/http";
import { markPrepared } from "@/lib/services/challenge";

// POST /api/v1/challenge/prepare — commit to today's challenge.
export const POST = apiRoute(async (request, user) => {
  const { challengeId } = await parseBody(request, ChallengeBody);
  await requireTodaysChallenge(user.id, challengeId);
  await markPrepared(user.id);
  return todayResponse(user.id);
});
