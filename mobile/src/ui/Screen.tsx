import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewProps,
} from "react-native";
import { SafeAreaView, type Edge } from "react-native-safe-area-context";

import { colors } from "./theme";

type ScreenProps = {
  children: ReactNode;
  /** Scrollable content (the default) or a fixed, vertically centered column. */
  scroll?: boolean;
  /** Pull-to-refresh and other ScrollView extras; ignored when `scroll` is false. */
  refreshControl?: ScrollViewProps["refreshControl"];
  /** Lift the content above the keyboard (forms). */
  keyboard?: boolean;
  /**
   * Safe-area edges to pad. Screens inside the tab bar skip the bottom edge,
   * which the tab bar already covers.
   */
  edges?: Edge[];
};

/** Every screen's frame: background, safe area, padding and spacing. */
export function Screen({
  children,
  scroll = true,
  refreshControl,
  keyboard,
  edges = ["top", "bottom"],
}: ScreenProps) {
  const body = scroll ? (
    <ScrollView
      contentContainerStyle={styles.content}
      // Inside the tab bar, lets the last lines scroll clear of it.
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      refreshControl={refreshControl}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.content, styles.fixed]}>{children}</View>
  );

  return (
    <SafeAreaView style={styles.screen} edges={edges}>
      {keyboard ? (
        <KeyboardAvoidingView
          style={styles.screen}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          {body}
        </KeyboardAvoidingView>
      ) : (
        body
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, gap: 16, paddingBottom: 48 },
  fixed: { flex: 1, justifyContent: "center", paddingBottom: 20 },
});
