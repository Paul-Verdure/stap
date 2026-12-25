import type { ProfileResponse } from "@stap/core/api-types";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Linking, StyleSheet, Switch, View } from "react-native";
import { useTranslations } from "use-intl";

import { useSlotLabel } from "@/features/onboarding/fields";
import { useUpdateProfile } from "@/lib/queries";
import {
  askPermission,
  getPermission,
  syncReminder,
  type PermissionState,
} from "@/lib/reminder-sync";
import { Body, Card, Cta, ErrorText, colors } from "@/ui";

/**
 * Notifications on/off. The switch is on only when both the stored setting and
 * the OS allow them, so it never promises a reminder that cannot arrive.
 *
 * It also keeps the schedule in step: whenever the setting, the rhythm, the
 * permission or the language changes, the scheduled notifications are redone.
 */
export function NotificationsCard({ profile }: { profile: ProfileResponse }) {
  const t = useTranslations();
  const slotLabel = useSlotLabel();
  const { mutate, isPending, isError } = useUpdateProfile();
  const [permission, setPermission] = useState<PermissionState | null>(null);
  const [asking, setAsking] = useState(false);
  const [scheduleFailed, setScheduleFailed] = useState(false);

  const { frequency, reminderTime, notificationsEnabled } = profile;
  const lastPermission = useRef<PermissionState | null>(null);
  const remember = useCallback((next: PermissionState) => {
    lastPermission.current = next;
    setPermission(next);
  }, []);

  useEffect(() => {
    void getPermission().then(remember);
    const sub = AppState.addEventListener("change", async (state) => {
      if (state !== "active") return;
      const before = lastPermission.current;
      const now = await getPermission();
      remember(now);
      // Back from Settings, where they were just allowed: that is the switch
      // being turned on, so do not ask for a second tap.
      if (before === "denied" && now === "granted" && !notificationsEnabled) {
        mutate({ notificationsEnabled: true });
      }
    });
    return () => sub.remove();
  }, [mutate, notificationsEnabled, remember]);

  const title = t("Push.reminderTitle");
  const body = t("Push.reminderBody");
  useEffect(() => {
    if (permission === null) return;
    let current = true;
    syncReminder({ frequency, reminderTime, notificationsEnabled }, { title, body }).then(
      () => current && setScheduleFailed(false),
      () => current && setScheduleFailed(true),
    );
    return () => {
      current = false;
    };
  }, [frequency, reminderTime, notificationsEnabled, permission, title, body]);

  async function toggle(on: boolean) {
    if (on) {
      setAsking(true);
      const answer = await askPermission();
      remember(answer);
      setAsking(false);
      // Refused: the setting stays off and the card now explains the way back.
      if (answer !== "granted") return;
    }
    if (on !== notificationsEnabled) mutate({ notificationsEnabled: on });
  }

  const denied = permission === "denied";
  const on = notificationsEnabled && permission === "granted";
  const label = t("Native.profile.notifications.label");

  return (
    <Card>
      <View style={styles.row}>
        <Body style={styles.label}>{label}</Body>
        <Switch
          accessibilityLabel={label}
          value={on}
          disabled={permission === null || denied || asking || isPending}
          onValueChange={(next) => void toggle(next)}
          trackColor={{ true: colors.accent, false: colors.hairline }}
          ios_backgroundColor={colors.hairline}
          thumbColor={colors.offwhite}
        />
      </View>
      {denied ? (
        <>
          <Body muted>{t("Native.profile.notifications.denied")}</Body>
          <Cta
            label={t("Native.profile.notifications.openSettings")}
            variant="ink"
            onPress={() => void Linking.openSettings()}
          />
        </>
      ) : (
        <Body muted>
          {!on
            ? t("Native.profile.notifications.off")
            : reminderTime
              ? t("Native.profile.notifications.on", {
                  days: frequency === "THREE_PER_WEEK" ? "weekly" : "daily",
                  time: slotLabel(reminderTime),
                })
              : t("Native.profile.notifications.noTime")}
        </Body>
      )}
      {isError && <ErrorText>{t("Profile.setup.saveError")}</ErrorText>}
      {on && scheduleFailed && (
        <ErrorText>{t("Native.profile.notifications.scheduleError")}</ErrorText>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  label: { flex: 1 },
});
