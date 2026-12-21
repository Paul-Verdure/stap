import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";

import { colors, fonts, radius, structural } from "./theme";

export type CtaVariant = "accent" | "ink" | "ghost";

type CtaProps = {
  label: string;
  onPress: () => void;
  variant?: CtaVariant;
  disabled?: boolean;
  loading?: boolean;
  accessibilityHint?: string;
};

const PALETTE: Record<CtaVariant, { bg: string; fg: string }> = {
  accent: { bg: colors.accent, fg: colors.onAccent },
  ink: { bg: colors.foreground, fg: colors.background },
  ghost: { bg: "transparent", fg: colors.foreground },
};

/** Primary call to action: the web `Cta`, same three variants. */
export function Cta({ label, onPress, variant = "accent", disabled, loading, accessibilityHint }: CtaProps) {
  const palette = PALETTE[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.cta,
        { backgroundColor: palette.bg, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 },
        // Minimal pressed feedback; richer motion belongs to the animation pass.
        pressed && styles.pressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.fg} />
      ) : (
        <Text style={[styles.label, { color: palette.fg }]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cta: {
    ...structural,
    minHeight: 52,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  pressed: { transform: [{ translateY: 1 }] },
  label: { fontFamily: fonts.bodySemi, fontSize: 16 },
});
