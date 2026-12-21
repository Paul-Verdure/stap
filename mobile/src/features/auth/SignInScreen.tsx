import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { supabase } from "@/lib/supabase";
import { Body, Cta, ErrorText, Screen, TextField, Title, colors, fonts } from "@/ui";

// Sign-in by emailed code (ADR 0005): the same Supabase OTP the web uses, so
// an existing account works as is. shouldCreateUser stays false here: an
// account is only created at the end of onboarding, once its answers exist.
export function SignInScreen() {
  const t = useTranslations("Login");
  const t2 = useTranslations("Native.onboarding");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const normalizedEmail = email.trim().toLowerCase();

  async function sendCode() {
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.signInWithOtp({
      email: normalizedEmail,
      options: { shouldCreateUser: false },
    });
    setBusy(false);
    if (error) setError(t("error"));
    else setSent(true);
  }

  async function verify() {
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.verifyOtp({
      email: normalizedEmail,
      token: code.trim(),
      type: "email",
    });
    setBusy(false);
    // On success the auth gate swaps this group for the tabs.
    if (error) setError(t("codeError"));
  }

  return (
    <Screen scroll={false} keyboard>
      <Text style={styles.brand}>Stap</Text>
      {!sent ? (
        <>
          <Title>{t("title")}</Title>
          <Body muted>{t("subtitle")}</Body>
          <TextField
            label={t("emailLabel")}
            placeholder={t("emailPlaceholder")}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            value={email}
            onChangeText={setEmail}
            onSubmitEditing={sendCode}
          />
          <Cta
            label={t("submit")}
            onPress={sendCode}
            loading={busy}
            disabled={!normalizedEmail.includes("@")}
          />
        </>
      ) : (
        <>
          <Title>{t("codeTitle")}</Title>
          <Body muted>{t("codeSentTo", { email: normalizedEmail })}</Body>
          <TextField
            label={t("codeLabel")}
            code
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoComplete="one-time-code"
            value={code}
            onChangeText={setCode}
          />
          <Cta label={t("verify")} onPress={verify} loading={busy} disabled={code.trim().length < 6} />
          <Cta
            label={t("changeEmail")}
            variant="ghost"
            onPress={() => {
              setSent(false);
              setCode("");
              setError(null);
            }}
          />
        </>
      )}
      {error && <ErrorText>{error}</ErrorText>}
      {!sent && (
        <View style={styles.signUp}>
          <Body muted>{t2("newHere")}</Body>
          <Cta label={t2("createAccount")} variant="ink" onPress={() => router.push("/onboarding")} />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  brand: { fontFamily: fonts.display, fontSize: 20, color: colors.accent },
  signUp: {
    gap: 12,
    marginTop: 16,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
  },
});
