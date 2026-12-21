import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fonts, radius, structural } from "./theme";

/* ===========================================================================
   Selection controls — the web's RadioRow, Chip and TimeSlot.
   ---------------------------------------------------------------------------
   Selected = the page inverted (ink surface, beige text). Single-select rows
   carry an amber dot, multi-select chips an amber check: that is how the two
   read apart without color alone. Press feedback stays minimal; motion and
   haptics belong to the animation pass.
=========================================================================== */

/** One option of a single-select list: label, description, optional tag. */
export function ChoiceRow({
  label,
  description,
  tag,
  selected,
  onPress,
}: {
  label: string;
  description?: string;
  tag?: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={description ? `${label}. ${description}` : label}
      onPress={onPress}
      style={({ pressed }) => [styles.row, selected && styles.selected, pressed && styles.pressed]}
    >
      <View style={styles.rowText}>
        <Text style={[styles.rowLabel, selected && styles.onSelected]}>{label}</Text>
        {description ? (
          <Text style={[styles.rowDesc, selected && styles.onSelectedMuted]}>{description}</Text>
        ) : null}
      </View>
      <View style={styles.rowEnd}>
        {tag ? <Text style={styles.tag}>{tag}</Text> : null}
        <View style={[styles.radio, selected && styles.radioOn]}>
          {selected ? <View style={styles.dot} /> : null}
        </View>
      </View>
    </Pressable>
  );
}

/** A toggle pill: multi-select chips and the reminder time slots. */
export function Chip({
  children,
  selected,
  disabled,
  onPress,
  multi,
}: {
  children: ReactNode;
  selected: boolean;
  disabled?: boolean;
  onPress: () => void;
  /** Multi-select membership shows a check; single-select does not. */
  multi?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole={multi ? "checkbox" : "radio"}
      accessibilityState={{ checked: selected, disabled: !!disabled }}
      // The check glyph is decoration: the checked state already says it.
      accessibilityLabel={typeof children === "string" ? children : undefined}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        selected && styles.selected,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      {multi && selected ? <Text style={styles.check}>✓</Text> : null}
      <Text style={[styles.chipLabel, selected && styles.onSelected]}>{children}</Text>
    </Pressable>
  );
}

/** "Step 2 of 5": a thin ink bar plus the count, read as one label. */
export function ProgressBar({ value, total, label }: { value: number; total: number; label: string }) {
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: total, now: value }}
      style={styles.progress}
    >
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${(value / total) * 100}%` }]} />
      </View>
      <Text style={styles.count}>
        {value}/{total}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    ...structural,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  selected: { backgroundColor: colors.selectedBg },
  pressed: { transform: [{ translateY: 1 }] },
  disabled: { opacity: 0.4 },
  rowText: { flex: 1, gap: 2 },
  rowLabel: { fontFamily: fonts.displayMedium, fontSize: 17, color: colors.foreground },
  rowDesc: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted },
  onSelected: { color: colors.selectedFg },
  onSelectedMuted: { color: colors.selectedMuted },
  rowEnd: { flexDirection: "row", alignItems: "center", gap: 12 },
  tag: {
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    color: colors.onAccent,
    backgroundColor: colors.accent,
    borderRadius: radius.sm,
    paddingHorizontal: 7,
    paddingVertical: 2,
    overflow: "hidden",
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.foreground,
    alignItems: "center",
    justifyContent: "center",
  },
  radioOn: { borderColor: colors.selectedFg },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent },
  chip: {
    ...structural,
    backgroundColor: colors.surface,
    borderRadius: 999,
    minHeight: 44,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  chipLabel: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.foreground },
  check: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.accent },
  progress: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  track: { flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.hairline, overflow: "hidden" },
  fill: { height: "100%", backgroundColor: colors.foreground },
  count: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.muted },
});
