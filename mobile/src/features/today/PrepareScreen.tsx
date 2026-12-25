import { Redirect, router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { useToday } from "@/lib/queries";
import { Body, Card, Cta, ErrorText, Eyebrow, Nl, colors, fonts } from "@/ui";

import { ChallengeHero } from "./ChallengeHero";
import { FocusScreen, goHome } from "./FocusScreen";
import { ListenButton } from "./ListenButton";
import { useChallengeError, usePrepare } from "./mutations";

/** Everything needed before saying the phrase, then the commitment. */
export function PrepareScreen() {
  const t = useTranslations();
  const challenge = useToday().data?.challenge;
  const prepare = usePrepare();
  const error = useChallengeError(prepare.error);

  if (!challenge) return <Redirect href="/" />;
  const { phrase } = challenge;
  // Once committed, what is left is to say it: the button moves on with them.
  const committed = challenge.state !== "PENDING" && !prepare.isSuccess;

  return (
    <FocusScreen
      title={t("Prepare.title")}
      footer={
        <>
          {error && <ErrorText>{error}</ErrorText>}
          {committed ? (
            <Cta label={`${t("Today.markDone")} ✓`} onPress={() => router.push("/validate")} />
          ) : (
            <>
              <Cta
                label={t("Prepare.commit")}
                loading={prepare.isPending}
                onPress={() => prepare.mutate({ challengeId: challenge.id }, { onSuccess: goHome })}
              />
              <Body muted style={styles.nudge}>
                {t("Prepare.commitNudge")}
              </Body>
            </>
          )}
        </>
      }
    >
      <ChallengeHero phrase={phrase} eyebrow={t("Prepare.recapEyebrow")} />

      <Card>
        <Eyebrow>{t("Prepare.situationTitle")}</Eyebrow>
        <Body>{phrase.situation}</Body>
      </Card>

      {phrase.reply && (
        <Card>
          <Eyebrow>{t("Prepare.replyTitle")}</Eyebrow>
          <Nl size={22}>{phrase.reply.nl}</Nl>
          {phrase.reply.meaning && <Body muted>{phrase.reply.meaning}</Body>}
          {phrase.reply.audioUrl && (
            <ListenButton
              key={phrase.reply.audioUrl}
              url={phrase.reply.audioUrl}
              variant="ink"
            />
          )}
        </Card>
      )}

      {phrase.tips.length > 0 && (
        <Card>
          <Eyebrow>{t("Prepare.tipsTitle")}</Eyebrow>
          {phrase.tips.map((tip, i) => (
            <View key={tip} style={styles.tip}>
              <Text style={styles.number}>{i + 1}</Text>
              <Body style={styles.tipText}>{tip}</Body>
            </View>
          ))}
        </Card>
      )}
    </FocusScreen>
  );
}

const styles = StyleSheet.create({
  nudge: { textAlign: "center", fontSize: 14 },
  tip: { flexDirection: "row", gap: 12 },
  number: {
    width: 22,
    height: 22,
    borderRadius: 11,
    overflow: "hidden",
    textAlign: "center",
    lineHeight: 22,
    fontFamily: fonts.bodySemi,
    fontSize: 13,
    color: colors.onAccent,
    backgroundColor: colors.accent,
  },
  tipText: { flex: 1 },
});
