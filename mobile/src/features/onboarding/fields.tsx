import {
  DEFAULT_REMINDER,
  FREQUENCIES,
  LEVELS,
  MAX_CONTEXTS,
  REMINDER_SLOTS,
  type DutchLevel,
  type Frequency,
  type ReminderSlot,
} from "@stap/core/onboarding";
import { StyleSheet, View } from "react-native";
import { useFormatter, useTranslations } from "use-intl";

import { Body, Chip, ChoiceRow, Eyebrow } from "@/ui";

/* ===========================================================================
   The onboarding's answer controls, ported from components/onboarding/
   fields.tsx with the same choices and the same catalog wording. Controlled
   and presentational: the flow owns the values. The profile session (S5) can
   compose them for its editors, as the web Profile does.
=========================================================================== */

/** "12:00" as the locale writes it ("12:00" / "12:00 PM"). */
export function useSlotLabel() {
  const format = useFormatter();
  return (slot: string) => {
    const [hours, minutes] = slot.split(":").map(Number);
    // A wall-clock time with no day attached: format it in UTC so the
    // device's own offset cannot shift it.
    return format.dateTime(new Date(Date.UTC(2000, 0, 1, hours ?? 0, minutes ?? 0)), {
      hour: "numeric",
      minute: "2-digit",
      timeZone: "UTC",
    });
  };
}

export function LevelSelect({
  value,
  onChange,
}: {
  value: DutchLevel | null;
  onChange: (level: DutchLevel) => void;
}) {
  const t = useTranslations("Onboarding");
  return (
    <View accessibilityRole="radiogroup" style={styles.list}>
      {LEVELS.map((code) => (
        <ChoiceRow
          key={code}
          label={t(`levels.${code}.name`)}
          description={t(`levels.${code}.desc`)}
          tag={code}
          selected={value === code}
          onPress={() => onChange(code)}
        />
      ))}
    </View>
  );
}

export function ContextMultiSelect({
  value,
  options,
  onChange,
}: {
  value: string[];
  options: { slug: string; name: string }[];
  onChange: (slugs: string[]) => void;
}) {
  const t = useTranslations("Onboarding");
  const toggle = (slug: string) => {
    const has = value.includes(slug);
    if (!has && value.length >= MAX_CONTEXTS) return;
    onChange(has ? value.filter((s) => s !== slug) : [...value, slug]);
  };
  return (
    <View style={styles.list}>
      <View style={styles.wrap}>
        {options.map((c) => (
          <Chip key={c.slug} multi selected={value.includes(c.slug)} onPress={() => toggle(c.slug)}>
            {c.name}
          </Chip>
        ))}
      </View>
      <Body muted>
        {t("contextsCount", { count: value.length, max: MAX_CONTEXTS })}
      </Body>
    </View>
  );
}

/**
 * Frequency plus reminder slot. Picking a frequency preselects its default
 * slot (ADR 0007: reminders on by default) unless the user already chose
 * one; "own pace" clears it, as on the web.
 */
export function FrequencyReminderSelect({
  frequency,
  reminderTime,
  onChange,
}: {
  frequency: Frequency | null;
  reminderTime: ReminderSlot | null;
  onChange: (next: { frequency: Frequency; reminderTime: ReminderSlot | null }) => void;
}) {
  const t = useTranslations();
  const slotLabel = useSlotLabel();
  const ownPace = frequency === "OWN_PACE";

  const pickFrequency = (next: Frequency) => {
    const hadNoSlotChoice = frequency === null || frequency === "OWN_PACE";
    onChange({
      frequency: next,
      reminderTime:
        next === "OWN_PACE" ? null : hadNoSlotChoice ? DEFAULT_REMINDER[next] : reminderTime,
    });
  };

  return (
    <View style={styles.section}>
      <View accessibilityRole="radiogroup" style={styles.list}>
        {FREQUENCIES.map((f) => (
          <ChoiceRow
            key={f}
            label={t(`Onboarding.frequency.${f}.name`)}
            // The web's "No reminders, no pressure" no longer describes the
            // product (ADR 0007); the native app says what own pace aims at.
            description={
              f === "OWN_PACE"
                ? t("Native.onboarding.ownPaceDesc")
                : t(`Onboarding.frequency.${f}.desc`)
            }
            selected={frequency === f}
            onPress={() => pickFrequency(f)}
          />
        ))}
      </View>

      {frequency !== null && !ownPace && (
        <View style={styles.list}>
          <Eyebrow>{t("Native.onboarding.reminderTitle")}</Eyebrow>
          <View accessibilityRole="radiogroup" style={styles.wrap}>
            {REMINDER_SLOTS.map((slot) => (
              <Chip
                key={slot}
                selected={reminderTime === slot}
                onPress={() => onChange({ frequency, reminderTime: slot })}
              >
                {slotLabel(slot)}
              </Chip>
            ))}
            <Chip
              selected={reminderTime === null}
              onPress={() => onChange({ frequency, reminderTime: null })}
            >
              {t("Onboarding.reminderOff")}
            </Chip>
          </View>
          <Body muted>{t("Native.onboarding.reminderHelper")}</Body>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 20 },
  list: { gap: 10 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
