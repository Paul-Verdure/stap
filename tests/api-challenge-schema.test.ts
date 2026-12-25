import { describe, expect, it } from "vitest";

import { ChallengeBody, ValidateChallengeBody } from "@/lib/api/challenge-schema";

const valid = { challengeId: "c1", feeling: "HESITANT", story: "", heardWords: ["dank je"] };
const accepts = (patch: object) => ValidateChallengeBody.safeParse({ ...valid, ...patch }).success;

describe("challenge request bodies", () => {
  it("needs the challenge acted on", () => {
    expect(ChallengeBody.safeParse({ challengeId: "c1" }).success).toBe(true);
    expect(ChallengeBody.safeParse({}).success).toBe(false);
    expect(ChallengeBody.safeParse(undefined).success).toBe(false);
  });

  it("accepts each feeling and refuses anything else", () => {
    for (const feeling of ["AT_EASE", "HESITANT", "MISSED"]) expect(accepts({ feeling })).toBe(true);
    expect(accepts({ feeling: "FAILED" })).toBe(false);
    expect(accepts({ feeling: undefined })).toBe(false);
  });

  it("caps the story and the heard words", () => {
    expect(accepts({ story: "x".repeat(280) })).toBe(true);
    expect(accepts({ story: "x".repeat(281) })).toBe(false);
    expect(accepts({ heardWords: Array(20).fill("ja") })).toBe(true);
    expect(accepts({ heardWords: Array(21).fill("ja") })).toBe(false);
    expect(accepts({ heardWords: ["x".repeat(65)] })).toBe(false);
  });
});
