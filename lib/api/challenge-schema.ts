import type { ChallengeRequest, ValidateChallengeRequest } from "@stap/core/api-types";
import {
  MAX_HEARD_WORDS,
  MAX_HEARD_WORD_LENGTH,
  MAX_STORY_LENGTH,
} from "@stap/core/challenge-config";
import { z } from "zod";

/* ===========================================================================
   /api/v1/challenge/* bodies — shape checks in front of the service, kept
   apart from the routes so they are unit-tested without Next or a database.
=========================================================================== */

export const ChallengeBody = z.object({
  challengeId: z.string().min(1).max(64),
}) satisfies z.ZodType<ChallengeRequest>;

export const ValidateChallengeBody = ChallengeBody.extend({
  feeling: z.enum(["AT_EASE", "HESITANT", "MISSED"]),
  story: z.string().max(MAX_STORY_LENGTH),
  heardWords: z.array(z.string().max(MAX_HEARD_WORD_LENGTH)).max(MAX_HEARD_WORDS),
}) satisfies z.ZodType<ValidateChallengeRequest>;
