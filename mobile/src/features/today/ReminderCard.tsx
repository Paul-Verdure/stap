import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import {
  cancelReminder,
  ensurePermission,
  getScheduledReminder,
  scheduleDailyReminder,
  scheduleTestReminder,
  type ScheduledReminder,
} from "@/lib/reminder";
import { Body, Card, Cta, ErrorText, Eyebrow, colors } from "@/ui";

/**
 * The reminder, armed in one tap from the home screen: the gap the PWA could
 * not close (5 of 6 users picked a slot, none ever switched push on).
 * Prototype behavior kept as is; the reminders session reworks it.
 */
export function ReminderCard({ slot }: { slot: string }) {
  const t = useTranslations();
  const [scheduled, setScheduled] = useState<ScheduledReminder | null>(null);
  const [denied, setDenied] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void getScheduledReminder().then(setScheduled);
  }, []);

  const content = { title: t("Push.reminderTitle"), body: t("Push.reminderBody") };

  async function enable() {
    setBusy(true);
    const ok = await ensurePermission();
    setDenied(!ok);
    if (ok) {
      await scheduleDailyReminder(slot, content);
      setScheduled({ time: slot, weekly: false });
    }
    setBusy(false);
  }

  async function disable() {
    await cancelReminder();
    setScheduled(null);
  }

  async function test() {
    if (await ensurePermission()) await scheduleTestReminder(10, content);
    else setDenied(true);
  }

  return (
    <Card style={scheduled ? undefined : styles.off}>
      <Eyebrow>{t("Native.reminder.title")}</Eyebrow>
      <Body>
        {scheduled ? t("Native.reminder.on", {
              time: scheduled.time,
              days: scheduled.weekly ? "weekly" : "daily",
            }) : t("Native.reminder.off")}
      </Body>
      {denied && <ErrorText>{t("Native.reminder.denied")}</ErrorText>}
      {scheduled ? (
        <View style={styles.row}>
          <View style={styles.flex}>
            <Cta label={t("Native.reminder.test")} variant="ink" onPress={test} />
          </View>
          <Cta label={t("Native.reminder.disable")} variant="ghost" onPress={disable} />
        </View>
      ) : (
        <Cta label={t("Native.reminder.enable", { time: slot })} onPress={enable} loading={busy} />
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  off: { borderColor: colors.accent, borderWidth: 2 },
  row: { flexDirection: "row", gap: 8 },
  flex: { flex: 1 },
});
