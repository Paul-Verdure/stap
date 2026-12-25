import type { TodayResponse } from "@stap/core/api-types";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { colors, fonts } from "@/ui";

/**
 * "2 of 5 steps this week": progress towards the weekly target (ADR 0007).
 * Never a streak: it starts over on Monday and no missed day takes from it.
 */
export function WeekProgress({
  week: { done, target },
  onHero = false,
}: {
  week: TodayResponse["week"];
  /** Drawn on the ink hero: the ink swaps to beige. */
  onHero?: boolean;
}) {
  const t = useTranslations("Native.today");
  const ink = onHero ? colors.heroFg : colors.foreground;
  // No ICU plurals here: Hermes ships without Intl.PluralRules.
  const label = t(done >= target ? "weekReached" : "week", { done, target });

  return (
    <View accessible accessibilityLabel={label} style={styles.wrap}>
      <View style={styles.cells}>
        {Array.from({ length: target }, (_, i) => (
          <View
            key={i}
            style={[styles.cell, { borderColor: ink }, i < done && { backgroundColor: ink }]}
          />
        ))}
      </View>
      <Text style={[styles.label, { color: onHero ? colors.heroFg : colors.muted }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 10 },
  cells: { flexDirection: "row", gap: 6 },
  cell: { width: 16, height: 16, borderRadius: 3, borderWidth: 1.5 },
  label: { flexShrink: 1, fontFamily: fonts.bodyMedium, fontSize: 14 },
});
