import type { TodayPhrase } from "@stap/core/api-types";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Eyebrow, Nl, colors, fonts, radius, structural } from "@/ui";

import { ListenButton } from "./ListenButton";

/** The invariant ink hero carrying the day's phrase, as on the web Home. */
export function ChallengeHero({
  phrase,
  eyebrow,
  status,
  detailed = true,
}: {
  phrase: TodayPhrase;
  eyebrow: string;
  /** Small amber pill, top right. */
  status?: string;
  /** Pronunciation and audio; the recap of the validation leaves them out. */
  detailed?: boolean;
}) {
  const t = useTranslations("Native");
  return (
    <HeroSurface>
      <View style={styles.top}>
        <Eyebrow color={colors.accent}>{eyebrow}</Eyebrow>
        {status ? <Pill>{status}</Pill> : null}
      </View>
      <Nl size={detailed ? 34 : 26} color={colors.heroFg}>
        {phrase.nl}
      </Nl>
      {detailed && <Text style={styles.phonetic}>{phrase.phonetic}</Text>}
      <Text style={styles.meaning}>{phrase.meaning}</Text>
      {phrase.context && (
        <Text style={styles.meta}>{t("where", { context: phrase.context })}</Text>
      )}
      {detailed && phrase.audioUrl && <ListenButton key={phrase.audioUrl} url={phrase.audioUrl} />}
    </HeroSurface>
  );
}

export function HeroSurface({ children }: { children: ReactNode }) {
  return <View style={styles.hero}>{children}</View>;
}

export function Pill({ children }: { children: string }) {
  return <Text style={styles.pill}>{children}</Text>;
}

const styles = StyleSheet.create({
  hero: {
    ...structural,
    backgroundColor: colors.heroBg,
    borderRadius: radius.xl,
    padding: 24,
    gap: 10,
  },
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  pill: {
    alignSelf: "flex-start",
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
  meta: { fontFamily: fonts.body, fontSize: 14, color: colors.heroMuted },
});
