import { useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from "react-native";

import { strings } from "../i18n";
import { supabase } from "../lib/supabase";
import { colors, fonts, radius, structural } from "../theme";
import { Body, Cta } from "../ui";

// Sign-in by emailed code (ADR 0005) — the same Supabase OTP the web uses, so
// an existing account works as is. Account creation stays on the web for the
// prototype: shouldCreateUser is false.
export function SignIn() {
  const t = strings(undefined);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function sendCode() {
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { shouldCreateUser: false },
    });
    setBusy(false);
    if (error) setError(t.genericError);
    else setSent(true);
  }

  async function verify() {
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.verifyOtp({
      email: email.trim().toLowerCase(),
      token: code.trim(),
      type: "email",
    });
    setBusy(false);
    // On success, onAuthStateChange in App switches to the Today screen.
    if (error) setError(t.genericError);
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.screen}
    >
      <View style={styles.inner}>
        <Text style={styles.brand}>Stap</Text>
        <Text style={styles.title}>{t.signInTitle}</Text>
        <Body muted>{t.signInBody}</Body>

        {!sent ? (
          <>
            <TextInput
              accessibilityLabel={t.email}
              placeholder={t.email}
              placeholderTextColor={colors.muted}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              textContentType="emailAddress"
              value={email}
              onChangeText={setEmail}
              style={styles.input}
            />
            <Cta label={t.sendCode} onPress={sendCode} loading={busy} disabled={!email.includes("@")} />
          </>
        ) : (
          <>
            <TextInput
              accessibilityLabel={t.code}
              placeholder={t.code}
              placeholderTextColor={colors.muted}
              keyboardType="number-pad"
              textContentType="oneTimeCode"
              autoComplete="one-time-code"
              value={code}
              onChangeText={setCode}
              style={[styles.input, styles.code]}
            />
            <Cta label={t.verify} onPress={verify} loading={busy} disabled={code.trim().length < 6} />
            <Cta label={t.otherEmail} variant="ghost" onPress={() => { setSent(false); setCode(""); }} />
          </>
        )}

        {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  inner: { flex: 1, justifyContent: "center", padding: 24, gap: 16 },
  brand: { fontFamily: fonts.display, fontSize: 20, color: colors.accent },
  title: { fontFamily: fonts.display, fontSize: 34, color: colors.foreground },
  input: {
    ...structural,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    minHeight: 52,
    paddingHorizontal: 16,
    fontFamily: fonts.body,
    fontSize: 17,
    color: colors.foreground,
  },
  code: { letterSpacing: 6, fontFamily: fonts.bodySemi, fontSize: 22 },
  error: { fontFamily: fonts.bodyMedium, color: colors.destructive },
});
