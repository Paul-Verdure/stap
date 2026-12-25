import type { TodayResponse } from "@stap/core/api-types";
import { useEffect, useState } from "react";
import { AppState, Linking, StyleSheet } from "react-native";
import { useTranslations } from "use-intl";

import { ensurePermission, hasPermission, syncReminders } from "@/lib/reminder";
import { Body, Card, Cta, ErrorText, Eyebrow, colors } from "@/ui";

/**
 * Offers to allow notifications when the account wants reminders but this
 * phone does not permit them yet (someone who signed up on the web, or on
 * another phone). Nothing to show otherwise: settings live in the profile.
 */
export function ReminderCard({ user }: { user: TodayResponse["user"] }) {
  const t = useTranslations("Native.reminder");
  const [allowed, setAllowed] = useState(true);
  const [denied, setDenied] = useState(false);
  const wanted = user.notificationsEnabled && (user.frequency === "OWN_PACE" || !!user.reminderTime);

  // Checked again on return: the user may come back from Settings.
  useEffect(() => {
    const check = () => void hasPermission().then(setAllowed);
    check();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") check();
    });
    return () => sub.remove();
  }, []);

  if (!wanted || allowed) return null;

  async function enable() {
    const ok = await ensurePermission();
    setAllowed(ok);
    setDenied(!ok);
    if (ok) await syncReminders();
  }

  return (
    <Card style={styles.card}>
      <Eyebrow>{t("title")}</Eyebrow>
      <Body>{user.reminderTime ? t("off") : t("offWeekly")}</Body>
      {denied ? (
        <>
          <ErrorText>{t("denied")}</ErrorText>
          <Cta label={t("openSettings")} variant="ink" onPress={() => void Linking.openSettings()} />
        </>
      ) : (
        <Cta
          label={user.reminderTime ? t("enable", { time: user.reminderTime }) : t("enableWeekly")}
          variant="ink"
          onPress={() => void enable()}
        />
      )}
    </Card>
  );
}

const styles = StyleSheet.create({ card: { borderColor: colors.accent, borderWidth: 2 } });
