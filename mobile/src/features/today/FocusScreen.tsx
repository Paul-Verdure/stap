import { router } from "expo-router";
import { useCallback, useEffect, useRef, type ComponentRef, type ReactNode } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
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
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const content = useRef<ComponentRef<typeof View>>(null);
  const visibleHeight = useRef(0);

  // iOS scrolls a focused field clear of the keyboard, not of the footer that
  // rides on top of it: bring its bottom edge just above the footer.
  const revealFocused = useCallback(() => {
    const field = TextInput.State.currentlyFocusedInput();
    if (!field || !content.current) return;
    field.measureLayout(content.current, (_x, y, _width, height) => {
      const target = y + height + CONTENT_SPACE - visibleHeight.current;
      scroll.current?.scrollTo({ y: Math.max(0, target), animated: true });
    });
  }, []);

  // Once more after the keyboard's animation: until it ends, iOS caps the
  // scroll at the range the view had without a keyboard.
  useEffect(() => {
    const shown = Keyboard.addListener("keyboardDidShow", revealFocused);
    return () => shown.remove();
  }, [revealFocused]);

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
          ref={scroll}
          // The keyboard and the footer's messages both resize the scroll view.
          onLayout={({ nativeEvent }) => {
            visibleHeight.current = nativeEvent.layout.height;
            revealFocused();
          }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          automaticallyAdjustKeyboardInsets={false}
        >
          {/* Focus events bubble: this catches a move from one field to the next. */}
          <View ref={content} onFocus={revealFocused} style={styles.content}>
            {children}
          </View>
        </ScrollView>
        <View style={styles.footer}>{footer}</View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const CONTENT_SPACE = 20;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  bar: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, minHeight: 48 },
  back: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  backGlyph: { fontFamily: fonts.bodySemi, fontSize: 30, lineHeight: 32, color: colors.foreground },
  title: { fontFamily: fonts.display, fontSize: 20, color: colors.foreground },
  content: { padding: CONTENT_SPACE, gap: CONTENT_SPACE },
  footer: {
    borderTopWidth: 1.5,
    borderTopColor: colors.foreground,
    backgroundColor: colors.background,
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 8,
  },
});
