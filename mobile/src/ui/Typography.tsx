import type { ReactNode } from "react";
import { StyleSheet, Text, type StyleProp, type TextStyle } from "react-native";

import { colors, fonts } from "./theme";

/** Small uppercase label above a block. */
export function Eyebrow({ children, color }: { children: ReactNode; color?: string }) {
  return <Text style={[styles.eyebrow, color ? { color } : null]}>{children}</Text>;
}

/** Display heading (Syne). `level` 1 is the screen title. */
export function Title({ children, level = 1 }: { children: ReactNode; level?: 1 | 2 }) {
  return (
    <Text accessibilityRole="header" style={[styles.title, level === 2 && styles.title2]}>
      {children}
    </Text>
  );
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

/** Running text (Inter). */
export function Body({
  children,
  muted,
  style,
}: {
  children: ReactNode;
  muted?: boolean;
  style?: StyleProp<TextStyle>;
}) {
  return <Text style={[styles.body, muted && styles.muted, style]}>{children}</Text>;
}

/** Inline error message, announced by screen readers. */
export function ErrorText({ children }: { children: ReactNode }) {
  return (
    <Text accessibilityRole="alert" style={styles.error}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  eyebrow: {
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    color: colors.muted,
  },
  title: { fontFamily: fonts.display, fontSize: 32, lineHeight: 38, color: colors.foreground },
  title2: { fontSize: 24, lineHeight: 30 },
  nl: { fontFamily: fonts.display, color: colors.foreground },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, color: colors.foreground },
  muted: { color: colors.muted },
  // No semantic red on Stap: an amber rule beside ink text marks the error.
  error: {
    fontFamily: fonts.bodyMedium,
    fontSize: 15,
    color: colors.foreground,
    borderLeftWidth: 3,
    borderLeftColor: colors.accent,
    paddingLeft: 10,
  },
});
