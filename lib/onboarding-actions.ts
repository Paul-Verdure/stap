"use server";

import { headers } from "next/headers";

import { normalizeCode } from "@/lib/auth/code";
import { getCurrentUser } from "@/lib/auth/user";
import type { OnboardingPayload } from "@/lib/onboarding";
import * as onboarding from "@/lib/services/onboarding";
import type { CompleteState } from "@/lib/services/onboarding";
import { safeLocale } from "@/lib/services/rules";
import { createClient } from "@/lib/supabase/server";

// Outcome of requesting the sign-up email. Unlike the login flow this one
// creates the account (shouldCreateUser), since onboarding IS sign-up.
export type StartState = { status: "idle" | "sent" | "error" };

// Outcome of verifying the code from that email.
export type VerifyState = { status: "verified" | "error" };

async function resolveOrigin() {
  const h = await headers();
  const origin = h.get("origin");
  if (origin) return origin;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  return `${proto}://${host}`;
}

export async function requestOnboardingCode(
  email: string,
  locale: string,
): Promise<StartState> {
  const clean = email.trim();
  if (!clean) return { status: "error" };

  const origin = await resolveOrigin();
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: clean,
    options: {
      shouldCreateUser: true,
      // The link lands back on onboarding (authenticated) and the flow
      // finalizes from there. It is the desktop shortcut; the code in the
      // same email is the path that also works inside the installed iOS app,
      // which cannot follow a link into itself at all (ADR 0005).
      emailRedirectTo: `${origin}/auth/confirm?next=/${safeLocale(locale)}/onboarding`,
    },
  });

  if (error) {
    console.error("onboarding signInWithOtp:", error.message);
    return { status: "error" };
  }
  return { status: "sent" };
}

// Verifies the code from that email. Deliberately does NOT redirect the way
// the sign-in action does: sign-up is only half done here — the answers are
// still sitting in the browser, and completeOnboarding below is what turns
// this session into an account. The flow calls the two in sequence, so the
// cookies verifyOtp writes here are already on the next request.
//
// `type: "email"` is right for a confirm-signup token as well as a magic-link
// one (verified against this project's auth server, see ADR 0005), so a
// returning address and a brand-new one take the same path.
export async function verifyOnboardingCode(
  email: string,
  code: string,
): Promise<VerifyState> {
  const clean = email.trim();
  const token = normalizeCode(code);
  if (!clean || !token) return { status: "error" };

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({
    email: clean,
    token,
    type: "email",
  });
  if (error) return { status: "error" };

  return { status: "verified" };
}

export type { CompleteState } from "@/lib/services/onboarding";

// Thin wrapper over lib/services/onboarding: the session verifyOnboardingCode
// just opened is what identifies the user.
export async function completeOnboarding(
  payload: OnboardingPayload,
): Promise<CompleteState> {
  const user = await getCurrentUser();
  if (!user) return { status: "error" };

  return onboarding.completeOnboarding(user.id, payload);
}
