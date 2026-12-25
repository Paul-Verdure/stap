import { requireTodaysChallenge, todayResponse } from "@/lib/api/challenge";
import { ValidateChallengeBody } from "@/lib/api/challenge-schema";
import { ApiError, apiRoute, parseBody } from "@/lib/api/http";
import { saveValidation } from "@/lib/services/challenge";

// POST /api/v1/challenge/validate — the step was taken: feeling, optional
// story, heard words. Sending it twice rewrites the same entry.
export const POST = apiRoute(async (request, user) => {
  const { challengeId, ...input } = await parseBody(request, ValidateChallengeBody);
  await requireTodaysChallenge(user.id, challengeId);
  const result = await saveValidation(user.id, input);
  if (result.status !== "ok") throw new ApiError("challenge_expired");
  return todayResponse(user.id);
});
