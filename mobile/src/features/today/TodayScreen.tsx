import { setAudioModeAsync, useAudioPlayer } from "expo-audio";
import { useEffect, useState } from "react";
import { ActivityIndicator, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { isApiError } from "@/lib/api";
import { signOut } from "@/lib/auth";
import { useRefreshOnFocus, useToday } from "@/lib/queries";
import { Body, Card, Cta, Eyebrow, Nl, Screen, colors, fonts, radius, structural } from "@/ui";

import { ReminderCard } from "./ReminderCard";

// Fallback slot when the user never picked one during web onboarding.
const DEFAULT_SLOT = "18:00";

export function TodayScreen() {
  const t = useTranslations();
  const today = useToday();
  const [pulling, setPulling] = useState(false);
  useRefreshOnFocus(today);

  useEffect(() => {
    // Phrases must play even with the iPhone's silent switch on.
    void setAudioModeAsync({ playsInSilentMode: true });
  }, []);

  if (today.isPending) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.foreground} />
      </View>
    );
  }

  if (today.isError) {
    const notOnboarded = isApiError(today.error, "not_onboarded");
    return (
      <Screen scroll={false} edges={["top"]}>
        <Body>{notOnboarded ? t("Native.notOnboarded") : t("Error.body")}</Body>
        <Cta label={t("Error.retry")} onPress={() => void today.refetch()} loading={today.isFetching} />
        <Cta label={t("Profile.account.signOut")} variant="ghost" onPress={() => void signOut()} />
      </Screen>
    );
  }

  const { challenge, user } = today.data;
  const phrase = challenge?.phrase;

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
      <Text accessibilityRole="header" style={styles.greeting}>
        {user.name ? t("Today.greeting", { name: user.name }) : t("Today.title")}
      </Text>

      {!phrase ? (
        <Body muted>{t("Today.noChallenge")}</Body>
      ) : (
        <>
          <View style={styles.hero}>
            <View style={styles.heroTop}>
              <Eyebrow color={colors.accent}>{t("Today.challengeEyebrow")}</Eyebrow>
              {challenge.state === "DONE" && <Text style={styles.pill}>{t("Today.doneStatus")}</Text>}
            </View>
            <Nl size={34} color={colors.heroFg}>
              {phrase.nl}
            </Nl>
            <Text style={styles.phonetic}>{phrase.phonetic}</Text>
            <Text style={styles.meaning}>{phrase.meaning}</Text>
            {phrase.context && (
              <Text style={styles.heroMeta}>{t("Native.where", { context: phrase.context })}</Text>
            )}
            {phrase.audioUrl && <ListenButton url={phrase.audioUrl} label={t("Native.listen")} />}
          </View>

          <ReminderCard slot={user.reminderTime ?? DEFAULT_SLOT} />

          <Card>
            <Eyebrow>{t("Prepare.situationTitle")}</Eyebrow>
            <Body>{phrase.situation}</Body>
          </Card>

          {phrase.tips.length > 0 && (
            <Card>
              <Eyebrow>{t("Prepare.tipsTitle")}</Eyebrow>
              {phrase.tips.map((tip) => (
                <Body key={tip}>• {tip}</Body>
              ))}
            </Card>
          )}

          {phrase.reply && (
            <Card>
              <Eyebrow>{t("Prepare.replyTitle")}</Eyebrow>
              <Nl size={22}>{phrase.reply.nl}</Nl>
              {phrase.reply.meaning && <Body muted>{phrase.reply.meaning}</Body>}
              {phrase.reply.audioUrl && (
                <ListenButton url={phrase.reply.audioUrl} label={t("Native.listen")} variant="ink" />
              )}
            </Card>
          )}
        </>
      )}
    </Screen>
  );
}

function ListenButton({
  url,
  label,
  variant = "accent",
}: {
  url: string;
  label: string;
  variant?: "accent" | "ink";
}) {
  const player = useAudioPlayer(url);
  return (
    <Cta
      label={`▶  ${label}`}
      variant={variant}
      onPress={() => {
        void player.seekTo(0);
        player.play();
      }}
    />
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
  // The invariant ink hero, as on the web Home.
  hero: {
    ...structural,
    backgroundColor: colors.heroBg,
    borderRadius: radius.xl,
    padding: 24,
    gap: 10,
  },
  heroTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  pill: {
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    color: colors.onAccent,
    backgroundColor: colors.accent,
    borderRadius: radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 3,
    overflow: "hidden",
  },
  phonetic: { fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.accent },
  meaning: { fontFamily: fonts.body, fontSize: 17, color: colors.heroFg },
  heroMeta: { fontFamily: fonts.body, fontSize: 14, color: colors.heroMuted },
});
