import { StyleSheet, TextInput, type TextInputProps } from "react-native";

import { colors, fonts, radius, structural } from "./theme";

type TextFieldProps = Omit<TextInputProps, "style" | "placeholderTextColor"> & {
  /** Read by screen readers; also the placeholder unless one is given. */
  label: string;
  /** Wide letter spacing for one-time codes. */
  code?: boolean;
};

/** Text input with the structural border; `multiline` makes it a small area. */
export function TextField({ label, code, placeholder, ...props }: TextFieldProps) {
  return (
    <TextInput
      accessibilityLabel={label}
      placeholder={placeholder ?? label}
      placeholderTextColor={colors.muted}
      style={[styles.input, code && styles.code, props.multiline && styles.multiline]}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    ...structural,
    // Explicit, so an input iOS recycles from a code field drops its spacing.
    letterSpacing: 0,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    minHeight: 52,
    paddingHorizontal: 16,
    fontFamily: fonts.body,
    fontSize: 17,
    color: colors.foreground,
  },
  multiline: { minHeight: 112, paddingTop: 14, paddingBottom: 14, textAlignVertical: "top" },
  code: { letterSpacing: 6, fontFamily: fonts.bodySemi, fontSize: 22 },
});
