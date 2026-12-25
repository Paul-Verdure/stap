import type { Feeling } from "@stap/core/api-types";
import { MAX_HEARD_WORDS, MAX_HEARD_WORD_LENGTH } from "@stap/core/challenge-config";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { TextField, colors, fonts, radius, structural } from "@/ui";

const FEELINGS = [
  { feeling: "AT_EASE", label: "atEase" },
  { feeling: "HESITANT", label: "hesitant" },
  { feeling: "MISSED", label: "missedIt" },
] as const;

/** How it went. Three shapes, so the choice never rests on color alone. */
export function FeelingSelect({
  value,
  onChange,
}: {
  value: Feeling | null;
  onChange: (feeling: Feeling) => void;
}) {
  const t = useTranslations("Validate");
  return (
    <View accessibilityRole="radiogroup" style={styles.feelings}>
      {FEELINGS.map(({ feeling, label }) => {
        const selected = value === feeling;
        return (
          <Pressable
            key={feeling}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={t(label)}
            onPress={() => onChange(feeling)}
            style={({ pressed }) => [
              styles.feeling,
              selected && styles.selected,
              pressed && styles.pressed,
            ]}
          >
            <FeelingShape feeling={feeling} selected={selected} />
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[styles.feelingLabel, selected && styles.onSelected]}
            >
              {t(label)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Solid = at ease, half = hesitant, amber = missed (the web's FeelShape). */
function FeelingShape({ feeling, selected }: { feeling: Feeling; selected: boolean }) {
  const ink = selected ? colors.selectedFg : colors.foreground;
  if (feeling === "MISSED") {
    return (
      <View
        style={[
          styles.shape,
          { backgroundColor: colors.accent, borderColor: selected ? ink : colors.accent },
        ]}
      />
    );
  }
  return (
    <View style={[styles.shape, { borderColor: ink }, feeling === "AT_EASE" && { backgroundColor: ink }]}>
      {feeling === "HESITANT" && <View style={[styles.half, { borderTopColor: ink }]} />}
    </View>
  );
}

/** The word typed but not added yet counts too, on save as on "+". */
export function withDraft(words: string[], draft: string): string[] {
  const word = draft.trim();
  return word && !words.includes(word) && words.length < MAX_HEARD_WORDS
    ? [...words, word]
    : words;
}

/** Free-text words heard in real life: removable chips plus an input. */
export function HeardWordsField({
  words,
  draft,
  onChangeWords,
  onChangeDraft,
}: {
  words: string[];
  draft: string;
  onChangeWords: (words: string[]) => void;
  onChangeDraft: (draft: string) => void;
}) {
  const t = useTranslations("Validate");
  const full = words.length >= MAX_HEARD_WORDS;

  const add = () => {
    onChangeWords(withDraft(words, draft));
    onChangeDraft("");
  };

  return (
    <View style={styles.words}>
      {words.length > 0 && (
        <View style={styles.chips}>
          {words.map((word) => (
            <Pressable
              key={word}
              accessibilityRole="button"
              accessibilityLabel={`${t("wordsRemove")}: ${word}`}
              onPress={() => onChangeWords(words.filter((w) => w !== word))}
              style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
            >
              <Text accessibilityLanguage="nl-NL" style={styles.chipLabel}>
                {word}
              </Text>
              <Text style={styles.remove}>×</Text>
            </Pressable>
          ))}
        </View>
      )}
      {!full && (
        <View style={styles.addRow}>
          <View style={styles.input}>
            <TextField
              label={t("wordsAdd")}
              placeholder={t("wordsPlaceholder")}
              value={draft}
              onChangeText={onChangeDraft}
              onSubmitEditing={add}
              submitBehavior="submit"
              returnKeyType="done"
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={MAX_HEARD_WORD_LENGTH}
            />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("wordsAdd")}
            onPress={add}
            style={({ pressed }) => [styles.add, pressed && styles.pressed]}
          >
            <Text style={styles.addGlyph}>+</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const SHAPE = 28;

const styles = StyleSheet.create({
  feelings: { flexDirection: "row", gap: 8 },
  feeling: {
    ...structural,
    flex: 1,
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 8,
    paddingVertical: 16,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  selected: { backgroundColor: colors.selectedBg },
  pressed: { transform: [{ translateY: 1 }] },
  feelingLabel: { fontFamily: fonts.displayMedium, fontSize: 14, color: colors.foreground },
  onSelected: { color: colors.selectedFg },
  shape: { width: SHAPE, height: SHAPE, borderRadius: 5, borderWidth: 1.5, overflow: "hidden" },
  // The upper-left triangle of the square, drawn with borders.
  half: {
    width: 0,
    height: 0,
    borderTopWidth: SHAPE,
    borderRightWidth: SHAPE,
    borderRightColor: "transparent",
  },
  words: { gap: 12 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    ...structural,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  chipLabel: { fontFamily: fonts.displayMedium, fontSize: 16, color: colors.foreground },
  remove: { fontFamily: fonts.bodyMedium, fontSize: 18, color: colors.muted },
  addRow: { flexDirection: "row", gap: 8 },
  input: { flex: 1 },
  add: {
    ...structural,
    width: 52,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  addGlyph: { fontFamily: fonts.bodySemi, fontSize: 24, lineHeight: 28, color: colors.foreground },
});
