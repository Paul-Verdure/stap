import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fonts, radius, structural } from "@/ui";

/** A tappable line: label, current value or description, chevron. */
export function SettingRow({
  label,
  value,
  onPress,
  role = "button",
  emphasis,
  busy,
}: {
  label: string;
  value?: string;
  onPress: () => void;
  role?: "button" | "link";
  /** Amber edge: marks the destructive entry, as on the web (never red). */
  emphasis?: boolean;
  busy?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={value ? `${label}. ${value}` : label}
      accessibilityState={{ busy: !!busy, disabled: !!busy }}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => [styles.row, emphasis && styles.emphasis, pressed && styles.pressed]}
    >
      <View style={styles.text}>
        <Text style={styles.label}>{label}</Text>
        {value ? <Text style={styles.value}>{value}</Text> : null}
      </View>
      {busy ? (
        <ActivityIndicator color={colors.foreground} />
      ) : (
        <Text style={styles.chevron}>›</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    ...structural,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  emphasis: { borderLeftWidth: 6, borderLeftColor: colors.accent },
  pressed: { transform: [{ translateY: 1 }] },
  text: { flex: 1, gap: 2 },
  label: { fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.foreground },
  value: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted },
  chevron: { fontFamily: fonts.bodySemi, fontSize: 22, color: colors.muted },
});
