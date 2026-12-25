import type { TodayResponse } from "@stap/core/api-types";
import { isoDate } from "@stap/core/date";
import { setAudioModeAsync } from "expo-audio";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useFormatter, useTranslations } from "use-intl";

import { isApiError } from "@/lib/api";
import { signOut } from "@/lib/auth";
import { useRefreshOnFocus, useToday } from "@/lib/queries";
import { Body, Card, Cta, Eyebrow, Nl, Screen, colors, fonts } from "@/ui";

import { ChallengeHero } from "./ChallengeHero";
import { ReminderCard } from "./ReminderCard";
import { WeekProgress } from "./WeekProgress";

/** The day's challenge: to do, prepared, done, or no chance today. */
export function TodayScreen() {
  const t = useTranslations();
  const today = useToday();
  const [pulling, setPulling] = useState(false);
  useRefreshOnFocus(today);

  useEffect(() => {
    // Phrases must play even with the iPhone's silent switch on.
    void setAudioModeAsync({ playsInSilentMode: true });
  }, []);

  // Data restored from disk, or left on screen overnight, may be a past day's.
  const { data } = today;
  // A fresh answer is trusted whatever its date: the phone's clock may be off.
  const current =
    data &&
    (!data.challenge ||
      data.challenge.date === isoDate(new Date()) ||
      !today.isStale);
  const { refetch } = today;
  const outdated = !!data && !current && !today.isFetching && !today.isError;
  useEffect(() => {
    if (outdated) void refetch();
  }, [outdated, refetch]);

  if (!current) {
    if (!today.isError || today.isFetching) {
      return (
        <View style={styles.center}>
          <ActivityIndicator color={colors.foreground} />
        </View>
      );
    }
    // A 409 never reaches this screen: the auth gate routes it to onboarding.
    const offline = isApiError(today.error, "network_error");
    return (
      <Screen scroll={false} edges={["top"]}>
        <Body>{offline ? t("Native.today.offlineEmpty") : t("Error.body")}</Body>
        <Cta label={t("Error.retry")} onPress={() => void today.refetch()} />
        <Cta label={t("Profile.account.signOut")} variant="ghost" onPress={() => void signOut()} />
      </Screen>
    );
  }

  const { challenge, user, week } = data;

  return (
    <Screen
      edges={["top"]}
      refreshControl={
        <RefreshControl
          refreshing={pulling}
          onRefresh={async () => {
            setPulling(true);
            await today.refetch();
            setPulling(false);
          }}
        />
      }
    >
      <Text style={styles.brand}>Stap</Text>
      {isApiError(today.error, "network_error") && (
        <Body muted>{t("Native.today.offline")}</Body>
      )}
      <Greeting name={user.name} state={challenge?.state} />
      <WeekProgress week={week} />
      {challenge ? (
        <ChallengeSection challenge={challenge} user={user} />
      ) : (
        <Body muted>{t("Today.noChallenge")}</Body>
      )}
    </Screen>
  );
}

type Challenge = NonNullable<TodayResponse["challenge"]>;

function Greeting({ name, state }: { name: string | null; state?: Challenge["state"] }) {
  const t = useTranslations("Today");
  const format = useFormatter();

  if (state === "DONE") {
    // Dutch praise, whatever the interface language (as on the web).
    return <Nl size={30}>{name ? `Goed gedaan, ${name}!` : "Goed gedaan!"}</Nl>;
  }
  const text = !name
    ? t("title")
    : state === "PREPARED"
      ? t("greetingReady", { name })
      : t("greeting", { name });
  return (
    <View>
      <Text accessibilityRole="header" style={styles.greeting}>
        {text}
      </Text>
      <Body muted>
        {format.dateTime(new Date(), { weekday: "long", day: "numeric", month: "long" })}
      </Body>
    </View>
  );
}

function ChallengeSection({ challenge, user }: { challenge: Challenge; user: TodayResponse["user"] }) {
  const t = useTranslations();
  const { state, phrase } = challenge;

  if (state === "DONE") {
    return (
      <>
        <ChallengeHero phrase={phrase} eyebrow={t("Today.doneBanner")} status={t("Today.doneStatus")} />
        <Card>
          <Eyebrow>{t("Today.tomorrowTitle")}</Eyebrow>
          <Body>{t("Today.tomorrowBody")}</Body>
        </Card>
        <ReminderCard user={user} />
      </>
    );
  }

  if (state === "SKIPPED") {
    return (
      <>
        <Card>
          <Eyebrow>{t("Native.today.noChanceTitle")}</Eyebrow>
          <Body>{t("Native.today.noChanceBody")}</Body>
          <Cta
            label={t("Native.today.noChanceUndo")}
            variant="ghost"
            onPress={() => router.push("/validate")}
          />
        </Card>
        <ChallengeHero phrase={phrase} eyebrow={t("Today.challengeEyebrow")} />
        <ReminderCard user={user} />
      </>
    );
  }

  const prepared = state === "PREPARED";
  const prepare = {
    label: prepared ? t("Today.resumePrep") : t("Today.getReady"),
    onPress: () => router.push("/prepare"),
  };
  const done = { label: `${t("Today.markDone")} ✓`, onPress: () => router.push("/validate") };
  // The amber button is always the next step of the loop.
  const [next, other] = prepared ? [done, prepare] : [prepare, done];

  return (
    <>
      <ChallengeHero
        phrase={phrase}
        eyebrow={t("Today.challengeEyebrow")}
        status={prepared ? t("Today.prepStatus") : undefined}
      />
      <Cta {...next} />
      <Cta {...other} variant="ink" />
      <ReminderCard user={user} />
    </>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
  },
  brand: { fontFamily: fonts.display, fontSize: 22, color: colors.foreground },
  greeting: { fontFamily: fonts.display, fontSize: 30, color: colors.foreground },
});
