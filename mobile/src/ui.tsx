import type { ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { colors, fonts, radius, structural } from "./theme";

type CtaProps = {
  label: string;
  onPress: () => void;
  variant?: "accent" | "ink" | "ghost";
  disabled?: boolean;
  loading?: boolean;
};

/** Primary call to action — the web `Cta`, same three variants. */
export function Cta({ label, onPress, variant = "accent", disabled, loading }: CtaProps) {
  const palette = {
    accent: { bg: colors.accent, fg: colors.foreground },
    ink: { bg: colors.foreground, fg: colors.background },
    ghost: { bg: "transparent", fg: colors.foreground },
  }[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.cta,
        { backgroundColor: palette.bg, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 },
        pressed && { transform: [{ translateY: 1 }] },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.fg} />
      ) : (
        <Text style={[styles.ctaLabel, { color: palette.fg }]}>{label}</Text>
      )}
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <Text style={styles.eyebrow}>{children}</Text>;
}

/** Dutch text. RN has no `lang` attribute; the accessibility language carries it. */
export function Nl({
  children,
  size = 32,
  color = colors.foreground,
}: {
  children: ReactNode;
  size?: number;
  color?: string;
}) {
  return (
    <Text
      accessibilityLanguage="nl-NL"
      style={[styles.nl, { fontSize: size, lineHeight: size * 1.15, color }]}
    >
      {children}
    </Text>
  );
}

export function Body({ children, muted }: { children: ReactNode; muted?: boolean }) {
  return <Text style={[styles.body, muted && { color: colors.muted }]}>{children}</Text>;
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
  ctaLabel: { fontFamily: fonts.bodySemi, fontSize: 16 },
  card: {
    ...structural,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 20,
    gap: 12,
  },
  eyebrow: {
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    color: colors.muted,
  },
  nl: { fontFamily: fonts.display, color: colors.foreground },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, color: colors.foreground },
});
