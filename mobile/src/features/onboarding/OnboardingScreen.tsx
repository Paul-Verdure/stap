import type { OnboardingRequest, OnboardingResponse } from "@stap/core/api-types";
import type { Locale } from "@stap/core/locales";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getCalendars } from "expo-localization";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, BackHandler, Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { apiFetch, isApiError } from "@/lib/api";
import { signOut, useSession } from "@/lib/auth";
import { deviceLocale } from "@/lib/i18n";
import { LAST_STEP, useOnboarding } from "@/lib/onboarding";
import { lifeContextsQuery, todayQuery } from "@/lib/queries";
import { ensurePermission, hasPermission, scheduleReminder } from "@/lib/reminder";
import { supabase } from "@/lib/supabase";
import {
  Body,
  Card,
  ChoiceRow,
  Cta,
  ErrorText,
  Eyebrow,
  Nl,
  ProgressBar,
  Screen,
  TextField,
  Title,
  colors,
  fonts,
} from "@/ui";

import { ContextMultiSelect, FrequencyReminderSelect, LevelSelect, useSlotLabel } from "./fields";

/* ===========================================================================
   Native onboarding — the web flow (components/onboarding/onboarding-flow.tsx)
   on the phone: language, name, level, life contexts, rhythm, then a recap
   that also asks for notifications (ADR 0007).

   Two ways in:
   - signed out, from "Create my account": answers first, then the emailed
     code creates the account (shouldCreateUser), then the answers are
     written (collect-then-sign-up, ADR 0005);
   - signed in without a profile (/today answers 409): same screens, no code,
     the answers go straight to POST /api/v1/onboarding.

   The permission is asked when the user commits on the last screen, right
   under the text saying when the reminder comes and why. Whatever the OS
   answers, the account is created; `notificationsEnabled` carries the answer.
=========================================================================== */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const COUNTED_STEPS = LAST_STEP;

type Phase = "collect" | "sending" | "code" | "finalizing" | "error";
type CodeNotice = "none" | "invalid" | "resent" | "sendFailed";

export function OnboardingScreen() {
  const t = useTranslations();
  const slotLabel = useSlotLabel();
  const queryClient = useQueryClient();
  const { session } = useSession();
  const { draft, patch, reset, setFinishing } = useOnboarding();
  const [phase, setPhase] = useState<Phase>("collect");
  const [code, setCode] = useState("");
  const [notice, setNotice] = useState<CodeNotice>("none");
  const [busy, setBusy] = useState(false);

  const locale: Locale = draft.locale ?? deviceLocale();
  const contexts = useQuery({ ...lifeContextsQuery(locale), enabled: draft.step >= 3 });
  const email = draft.email.trim().toLowerCase();
  const signedIn = !!session;

  const goTo = (step: number) => patch({ step: Math.max(0, Math.min(LAST_STEP, step)) });

  // Android's back button walks the steps before it leaves the flow.
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (phase !== "collect" || draft.step === 0) return false;
      goTo(draft.step - 1);
      return true;
    });
    return () => sub.remove();
  });

  const wantsReminder = draft.frequency !== null && draft.frequency !== "OWN_PACE" && !!draft.reminderTime;

  /** Write the answers for the now signed-in user, arm the reminder, enter the app. */
  async function finalize() {
    setPhase("finalizing");
    const { level, frequency } = draft;
    if (!level || !frequency) {
      setPhase("error");
      return;
    }
    const notificationsEnabled = await hasPermission();
    const body: OnboardingRequest = {
      displayName: draft.displayName.trim(),
      locale,
      level,
      contexts: draft.contexts,
      frequency,
      reminderTime: frequency === "OWN_PACE" ? null : draft.reminderTime,
      timezone: getCalendars()[0]?.timeZone ?? "Europe/Amsterdam",
      notificationsEnabled,
    };
    try {
      await apiFetch<OnboardingResponse>("/api/v1/onboarding", {
        method: "POST",
        body: JSON.stringify(body),
      });
    } catch (error) {
      // The email already had a finished profile: it is now signed in, so
      // enter the app on that profile and leave its reminder settings alone.
      if (isApiError(error, "already_onboarded")) return enterApp();
      setPhase("error");
      return;
    }
    if (notificationsEnabled && body.reminderTime) {
      // A failed schedule must not undo a created account: Today's reminder
      // card offers to arm it again.
      await scheduleReminder(frequency, body.reminderTime, {
        title: t("Push.reminderTitle"),
        body: t("Push.reminderBody"),
      }).catch(() => undefined);
    }
    await enterApp();
  }

  async function enterApp() {
    // Load today's challenge before the gate swaps in the tabs, so Today
    // opens on the phrase rather than a spinner.
    await queryClient.fetchQuery({ ...todayQuery(), staleTime: 0 }).catch(() => undefined);
    reset();
    setFinishing(false);
  }

  async function sendCode(): Promise<boolean> {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      // Onboarding is sign-up: this is the one place an account is created.
      options: { shouldCreateUser: true },
    });
    return !error;
  }

  // The commit on the last screen: permission first, in context, then either
  // the code (signed out) or the write (signed in).
  async function handleFinish() {
    setBusy(true);
    if (wantsReminder && !(await hasPermission())) await ensurePermission();
    if (signedIn) {
      setFinishing(true);
      setBusy(false);
      await finalize();
      return;
    }
    setPhase("sending");
    const sent = await sendCode();
    setBusy(false);
    setPhase(sent ? "code" : "error");
  }

  async function handleVerify() {
    setNotice("none");
    setBusy(true);
    // From here a session appears mid-flow: tell the gate to keep us up.
    setFinishing(true);
    const { error } = await supabase.auth.verifyOtp({ email, token: code.trim(), type: "email" });
    setBusy(false);
    if (error) {
      setFinishing(false);
      setNotice("invalid");
      return;
    }
    await finalize();
  }

  async function handleResend() {
    setNotice("none");
    setBusy(true);
    const sent = await sendCode();
    setBusy(false);
    setNotice(sent ? "resent" : "sendFailed");
  }

  // --- Terminal phases --------------------------------------------------------

  if (phase === "code") {
    return (
      <Screen scroll={false} keyboard>
        <Title>{t("Onboarding.codeTitle")}</Title>
        <Body muted>{t("Onboarding.codeSentTo", { email })}</Body>
        <TextField
          label={t("Onboarding.codeLabel")}
          code
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="one-time-code"
          autoFocus
          value={code}
          onChangeText={setCode}
        />
        {notice === "invalid" && <ErrorText>{t("Onboarding.codeError")}</ErrorText>}
        {notice === "resent" && <Body muted>{t("Onboarding.resent")}</Body>}
        {notice === "sendFailed" && <ErrorText>{t("Onboarding.errorGeneric")}</ErrorText>}
        <Cta
          label={busy ? t("Onboarding.verifying") : t("Onboarding.verify")}
          onPress={() => void handleVerify()}
          loading={busy}
          disabled={code.trim().length < 6}
        />
        <Cta label={t("Onboarding.resend")} variant="ghost" onPress={() => void handleResend()} />
        <Cta
          label={t("Onboarding.changeEmail")}
          variant="ghost"
          onPress={() => {
            setCode("");
            setNotice("none");
            setPhase("collect");
          }}
        />
      </Screen>
    );
  }

  if (phase === "finalizing" || phase === "sending") {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.foreground} />
        <Body muted>{phase === "sending" ? t("Onboarding.sending") : t("Onboarding.finalizing")}</Body>
      </View>
    );
  }

  if (phase === "error") {
    return (
      <Screen scroll={false}>
        <ErrorText>{t("Onboarding.errorGeneric")}</ErrorText>
        <Cta
          label={t("Onboarding.retry")}
          // Signed in by now: only the write is left to retry.
          onPress={() => (signedIn ? void finalize() : setPhase("collect"))}
        />
      </Screen>
    );
  }

  // --- Collection stepper -----------------------------------------------------

  const { step } = draft;
  const canContinue =
    (step === 1 && draft.displayName.trim().length > 0) ||
    (step === 2 && draft.level !== null) ||
    (step === 3 && draft.contexts.length > 0) ||
    (step === 4 && draft.frequency !== null);
  const next = <Cta label={t("Onboarding.next")} onPress={() => goTo(step + 1)} disabled={!canContinue} />;

  return (
    <Screen keyboard>
      {step >= 1 && (
        <View style={styles.top}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("Onboarding.back")}
            hitSlop={12}
            onPress={() => goTo(step - 1)}
            style={styles.back}
          >
            <Text style={styles.backGlyph}>‹</Text>
          </Pressable>
          <ProgressBar
            value={step}
            total={COUNTED_STEPS}
            label={t("Onboarding.progress", { current: step, total: COUNTED_STEPS })}
          />
        </View>
      )}

      {step === 0 && (
        <>
          <Text style={styles.brand}>Stap</Text>
          {signedIn && (
            <>
              <Title level={2}>{t("Native.onboarding.resumeTitle")}</Title>
              <Body muted>{t("Native.onboarding.resumeBody")}</Body>
            </>
          )}
          <Title>{t("Onboarding.languagePrompt")}</Title>
          <View accessibilityRole="radiogroup" style={styles.list}>
            <ChoiceRow
              label="English"
              description="I speak English"
              selected={draft.locale === "en"}
              onPress={() => patch({ locale: "en", step: 1 })}
            />
            <ChoiceRow
              label="Français"
              description="Je parle français"
              selected={draft.locale === "fr"}
              onPress={() => patch({ locale: "fr", step: 1 })}
            />
          </View>
          <Body muted>
            {t("Onboarding.languageTeaser")} <Text accessibilityLanguage="nl-NL">Nederlands komt later.</Text>
          </Body>
          {signedIn ? (
            <>
              {session.user.email && (
                <Body muted>{t("Native.onboarding.signedInAs", { email: session.user.email })}</Body>
              )}
              <Cta label={t("Profile.account.signOut")} variant="ghost" onPress={() => void signOut()} />
            </>
          ) : (
            <Cta
              label={t("Onboarding.haveAccount")}
              variant="ghost"
              onPress={() => (router.canGoBack() ? router.back() : router.replace("/sign-in"))}
            />
          )}
        </>
      )}

      {step === 1 && (
        <>
          <Title>{t("Onboarding.s2Title")}</Title>
          <TextField
            label={t("Onboarding.nameLabel")}
            placeholder={t("Onboarding.namePlaceholder")}
            autoComplete="given-name"
            textContentType="givenName"
            autoCapitalize="words"
            maxLength={50}
            returnKeyType="next"
            value={draft.displayName}
            onChangeText={(displayName) => patch({ displayName })}
            onSubmitEditing={() => canContinue && goTo(2)}
          />
          <Body muted>{t("Onboarding.nameHelper")}</Body>
          {next}
        </>
      )}

      {step === 2 && (
        <>
          <Title>{t("Onboarding.s3Title")}</Title>
          <LevelSelect value={draft.level} onChange={(level) => patch({ level })} />
          {next}
        </>
      )}

      {step === 3 && (
        <>
          <Title>{t("Onboarding.s4Title")}</Title>
          <Body muted>{t("Onboarding.contextsHelper")}</Body>
          {contexts.isPending ? (
            <ActivityIndicator color={colors.foreground} />
          ) : contexts.isError ? (
            <>
              <ErrorText>{t("Onboarding.errorGeneric")}</ErrorText>
              <Cta label={t("Onboarding.retry")} variant="ink" onPress={() => void contexts.refetch()} />
            </>
          ) : (
            <ContextMultiSelect
              value={draft.contexts}
              options={contexts.data.contexts}
              onChange={(slugs) => patch({ contexts: slugs })}
            />
          )}
          {next}
        </>
      )}

      {step === 4 && (
        <>
          <Title>{t("Onboarding.s5Title")}</Title>
          <FrequencyReminderSelect
            frequency={draft.frequency}
            reminderTime={draft.reminderTime}
            onChange={({ frequency, reminderTime }) => patch({ frequency, reminderTime })}
          />
          {next}
        </>
      )}

      {step === 5 && (
        <>
          <Title>{t("Onboarding.s6Title")}</Title>
          <Nl size={28}>Klaar, {draft.displayName.trim()}!</Nl>

          <Card>
            <RecapRow label={t("Onboarding.recapName")} value={draft.displayName.trim()} />
            {draft.level && (
              <RecapRow
                label={t("Onboarding.recapLevel")}
                value={`${t(`Onboarding.levels.${draft.level}.name`)} (${draft.level})`}
              />
            )}
            <RecapRow
              label={t("Onboarding.recapContexts")}
              value={(contexts.data?.contexts ?? [])
                .filter((c) => draft.contexts.includes(c.slug))
                .map((c) => c.name)
                .join(", ")}
            />
            {draft.frequency && (
              <RecapRow
                label={t("Onboarding.recapRhythm")}
                value={t(`Onboarding.frequency.${draft.frequency}.name`)}
              />
            )}
          </Card>

          <Card style={wantsReminder ? styles.reminderOn : undefined}>
            <Eyebrow>{t("Native.onboarding.remindersTitle")}</Eyebrow>
            {wantsReminder && draft.reminderTime && draft.frequency ? (
              <>
                <Body>
                  {t("Native.onboarding.remindersWhen", {
                    frequency: draft.frequency,
                    time: slotLabel(draft.reminderTime),
                  })}
                </Body>
                <Body muted>{t("Native.onboarding.remindersWhy")}</Body>
                <Body muted>{t("Native.onboarding.remindersAsk")}</Body>
              </>
            ) : (
              <Body muted>{t("Native.onboarding.remindersNone")}</Body>
            )}
          </Card>

          {!signedIn && (
            <>
              <TextField
                label={t("Onboarding.emailLabel")}
                placeholder={t("Onboarding.emailPlaceholder")}
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                textContentType="emailAddress"
                value={draft.email}
                onChangeText={(value) => patch({ email: value })}
              />
              <Body muted>{t("Onboarding.emailHelper")}</Body>
            </>
          )}

          <Cta
            label={
              wantsReminder ? t("Native.onboarding.finishWithReminder") : t("Native.onboarding.finish")
            }
            onPress={() => void handleFinish()}
            loading={busy}
            disabled={!signedIn && !EMAIL_RE.test(email)}
          />
          <Cta label={t("Onboarding.edit")} variant="ghost" onPress={() => goTo(1)} />
        </>
      )}
    </Screen>
  );
}

function RecapRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.recapRow}>
      <Text style={styles.recapLabel}>{label}</Text>
      <Text style={styles.recapValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    backgroundColor: colors.background,
  },
  brand: { fontFamily: fonts.display, fontSize: 20, color: colors.accent },
  top: { flexDirection: "row", alignItems: "center", gap: 12 },
  back: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  backGlyph: { fontFamily: fonts.bodySemi, fontSize: 30, lineHeight: 32, color: colors.foreground },
  list: { gap: 10 },
  reminderOn: { borderColor: colors.accent, borderWidth: 2 },
  recapRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", gap: 12 },
  recapLabel: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
  recapValue: {
    flexShrink: 1,
    textAlign: "right",
    fontFamily: fonts.bodyMedium,
    fontSize: 16,
    color: colors.foreground,
  },
});
