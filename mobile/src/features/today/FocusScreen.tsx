import { router } from "expo-router";
import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTranslations } from "use-intl";

import { colors, fonts } from "@/ui";

/** Back to Today, whatever is stacked above it. */
export function goHome() {
  if (router.canDismiss()) router.dismissAll();
  else router.replace("/");
}

/**
 * Focus mode, as on the web: a title bar with a way back, no tab bar, and the
 * one action that matters pinned to the bottom, above the keyboard.
 */
export function FocusScreen({
  title,
  footer,
  children,
}: {
  title: string;
  footer: ReactNode;
  children: ReactNode;
}) {
  const t = useTranslations("Nav");
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.bar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("back")}
          hitSlop={8}
          onPress={() => (router.canGoBack() ? router.back() : goHome())}
          style={styles.back}
        >
          <Text style={styles.backGlyph}>‹</Text>
        </Pressable>
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
      </View>
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          automaticallyAdjustKeyboardInsets={false}
        >
          {children}
        </ScrollView>
        <View style={styles.footer}>{footer}</View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  bar: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, minHeight: 48 },
  back: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  backGlyph: { fontFamily: fonts.bodySemi, fontSize: 30, lineHeight: 32, color: colors.foreground },
  title: { fontFamily: fonts.display, fontSize: 20, color: colors.foreground },
  content: { padding: 20, gap: 20 },
  footer: {
    borderTopWidth: 1.5,
    borderTopColor: colors.foreground,
    backgroundColor: colors.background,
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 8,
  },
});
