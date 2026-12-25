import type { ProfileResponse } from "@stap/core/api-types";
import { LOCALES } from "@stap/core/locales";
import { REMINDER_SLOTS, type ReminderSlot } from "@stap/core/onboarding";
import { useMutation, useQuery } from "@tanstack/react-query";
import Constants from "expo-constants";
import { useState } from "react";
import { ActivityIndicator, Linking, StyleSheet, View } from "react-native";
import { useLocale, useTranslations } from "use-intl";

import {
  ContextMultiSelect,
  FrequencyReminderSelect,
  LevelSelect,
  useSlotLabel,
} from "@/features/onboarding/fields";
import { webUrl } from "@/lib/api";
import { signOut } from "@/lib/auth";
import { shareDataExport } from "@/lib/data-export";
import { lifeContextsQuery, profileQuery, useRefreshOnFocus } from "@/lib/queries";
import { Body, Card, ChoiceRow, Cta, ErrorText, Eyebrow, Screen, Title, colors } from "@/ui";

import { DeleteAccountSheet } from "./DeleteAccountSheet";
import { NotificationsCard } from "./NotificationsCard";
import { SettingRow } from "./SettingRow";
import { SettingSheet } from "./SettingSheet";

export function ProfileScreen() {
  const t = useTranslations();
  const profile = useQuery(profileQuery());
  useRefreshOnFocus(profile);

  return (
    <Screen edges={["top"]}>
      <Title>{t("Profile.title")}</Title>
      {profile.data ? (
        <Settings profile={profile.data} />
      ) : profile.isError ? (
        <>
          <ErrorText>{t("Native.profile.loadError")}</ErrorText>
          <Cta
            label={t("Error.retry")}
            onPress={() => void profile.refetch()}
            loading={profile.isFetching}
          />
          {/* Never trap someone in an account whose settings do not load. */}
          <Cta label={t("Profile.account.signOut")} variant="ghost" onPress={() => void signOut()} />
        </>
      ) : (
        <ActivityIndicator color={colors.foreground} />
      )}
    </Screen>
  );
}

type OpenSheet = "level" | "contexts" | "rhythm" | "language" | "delete" | null;

const asSlot = (time: string | null): ReminderSlot | null =>
  REMINDER_SLOTS.find((slot) => slot === time) ?? null;

function Settings({ profile }: { profile: ProfileResponse }) {
  const t = useTranslations();
  const locale = useLocale();
  const slotLabel = useSlotLabel();
  const [sheet, setSheet] = useState<OpenSheet>(null);
  const contexts = useQuery(lifeContextsQuery(locale));
  const exportData = useMutation({
    mutationFn: () => shareDataExport(t("Profile.account.export")),
  });

  const close = () => setSheet(null);
  const notSet = t("Profile.setup.notSet");
  const { level, frequency, reminderTime } = profile;

  const contextNames = contexts.data?.contexts
    .filter((c) => profile.contexts.includes(c.slug))
    .map((c) => c.name)
    .join(", ");
  const frequencyName = frequency && t(`Onboarding.frequency.${frequency}.name`);

  return (
    <>
      <Card>
        <Title level={2}>{profile.displayName ?? t("Profile.identity.namelessFallback")}</Title>
        <Body muted>{t("Native.profile.signedInAs", { email: profile.email })}</Body>
      </Card>

      <View style={styles.section}>
        <Eyebrow>{t("Profile.setup.title")}</Eyebrow>
        <SettingRow
          label={t("Profile.setup.levelLabel")}
          value={level ? `${t(`Onboarding.levels.${level}.name`)} (${level})` : notSet}
          onPress={() => setSheet("level")}
        />
        <SettingRow
          label={t("Profile.setup.contextsLabel")}
          // While the names load, or if they cannot: no value rather than slugs.
          value={profile.contexts.length === 0 ? notSet : contextNames}
          onPress={() => setSheet("contexts")}
        />
        <SettingRow
          label={t("Profile.setup.frequencyLabel")}
          value={
            !frequencyName
              ? notSet
              : reminderTime
                ? t("Native.profile.rhythmValue", {
                    frequency: frequencyName,
                    time: slotLabel(reminderTime),
                  })
                : frequencyName
          }
          onPress={() => setSheet("rhythm")}
        />
        <SettingRow
          label={t("Profile.setup.languageLabel")}
          value={LANGUAGE_NAMES[profile.locale]}
          onPress={() => setSheet("language")}
        />
      </View>

      <View style={styles.section}>
        <Eyebrow>{t("Native.profile.notifications.title")}</Eyebrow>
        <NotificationsCard profile={profile} />
      </View>

      <View style={styles.section}>
        <Eyebrow>{t("Profile.account.title")}</Eyebrow>
        <SettingRow
          label={t("Profile.account.export")}
          value={t("Native.profile.exportDesc")}
          busy={exportData.isPending}
          onPress={() => exportData.mutate()}
        />
        {exportData.isError && <ErrorText>{t("Profile.account.exportError")}</ErrorText>}
        <Cta label={t("Profile.account.signOut")} variant="ink" onPress={() => void signOut()} />
        <SettingRow
          label={t("Profile.account.delete.row")}
          emphasis
          onPress={() => setSheet("delete")}
        />
      </View>

      <View style={styles.section}>
        <SettingRow
          role="link"
          label={t("Profile.footer.links.privacy")}
          onPress={() => void Linking.openURL(webUrl(`/${locale}/legal/privacy`))}
        />
        <SettingRow
          role="link"
          label={t("Profile.footer.links.terms")}
          onPress={() => void Linking.openURL(webUrl(`/${locale}/legal/terms`))}
        />
        <Body muted style={styles.version}>
          {t("Profile.footer.version", { version: Constants.expoConfig?.version ?? "?" })}
        </Body>
      </View>

      {sheet === "level" && (
        <SettingSheet
          title={t("Profile.setup.levelTitle")}
          initial={level}
          toUpdate={(draft) => (draft ? { level: draft } : null)}
          onClose={close}
        >
          {(draft, setDraft) => <LevelSelect value={draft} onChange={setDraft} />}
        </SettingSheet>
      )}

      {sheet === "contexts" && (
        <SettingSheet
          title={t("Profile.setup.contextsTitle")}
          subtitle={t("Onboarding.contextsHelper")}
          initial={profile.contexts}
          toUpdate={(draft) =>
            contexts.data && draft.length > 0 ? { contexts: draft } : null
          }
          onClose={close}
        >
          {(draft, setDraft) =>
            contexts.data ? (
              <ContextMultiSelect
                value={draft}
                options={contexts.data.contexts}
                onChange={setDraft}
              />
            ) : contexts.isError ? (
              <>
                <ErrorText>{t("Onboarding.errorGeneric")}</ErrorText>
                <Cta
                  label={t("Onboarding.retry")}
                  variant="ink"
                  onPress={() => void contexts.refetch()}
                />
              </>
            ) : (
              <ActivityIndicator color={colors.foreground} />
            )
          }
        </SettingSheet>
      )}

      {sheet === "rhythm" && (
        <SettingSheet
          title={t("Profile.setup.frequencyTitle")}
          initial={{ frequency, reminderTime: asSlot(reminderTime) }}
          toUpdate={(draft) =>
            draft.frequency
              ? { frequency: draft.frequency, reminderTime: draft.reminderTime }
              : null
          }
          onClose={close}
        >
          {(draft, setDraft) => <FrequencyReminderSelect {...draft} onChange={setDraft} />}
        </SettingSheet>
      )}

      {sheet === "language" && (
        <SettingSheet
          title={t("Profile.setup.languageTitle")}
          subtitle={t("Profile.setup.languageSubtitle")}
          initial={profile.locale}
          toUpdate={(draft) => ({ locale: draft })}
          onClose={close}
        >
          {(draft, setDraft) => (
            <View accessibilityRole="radiogroup" style={styles.section}>
              {LOCALES.map((code) => (
                <ChoiceRow
                  key={code}
                  label={LANGUAGE_NAMES[code]}
                  selected={draft === code}
                  onPress={() => setDraft(code)}
                />
              ))}
            </View>
          )}
        </SettingSheet>
      )}

      {sheet === "delete" && (
        <DeleteAccountSheet
          onClose={close}
          onDeleted={() => {
            close();
            // Drops the session, and with it the caches, the draft and the
            // scheduled notifications (see AuthProvider); the gate then shows
            // the sign-in screen.
            void signOut();
          }}
        />
      )}
    </>
  );
}

/** Each language in its own name, so it is recognizable from the other one. */
const LANGUAGE_NAMES = { en: "English", fr: "Français" } as const;

const styles = StyleSheet.create({
  section: { gap: 10 },
  version: { textAlign: "center", fontSize: 14 },
});
