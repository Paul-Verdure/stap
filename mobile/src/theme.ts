// The web app's frozen "soft brutalism" tokens (app/globals.css), restated for
// React Native. No other colors.
export const colors = {
  background: "#F5F0E8",
  foreground: "#1A1A1A",
  surface: "#FFFFFF",
  accent: "#E8A020",
  muted: "#5A5650",
  border: "#E8E4DC",
  destructive: "#B45309",
} as const;

export const radius = { sm: 6, md: 12, lg: 16, xl: 28 } as const;

export const fonts = {
  display: "Syne_700Bold",
  displayMedium: "Syne_600SemiBold",
  body: "Inter_400Regular",
  bodyMedium: "Inter_500Medium",
  bodySemi: "Inter_600SemiBold",
} as const;

/** The web `border-structural` utility: 1.5px solid foreground. */
export const structural = {
  borderWidth: 1.5,
  borderColor: colors.foreground,
} as const;
