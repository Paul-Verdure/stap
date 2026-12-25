// The web app's frozen "soft brutalism" tokens (app/globals.css, light theme),
// restated for React Native. No other colors: as on the web, there is no
// semantic red or green, and error states reuse amber + ink.
export const colors = {
  background: "#F5F0E8",
  surface: "#FBF7F0",
  offwhite: "#FFFFFF",
  foreground: "#1A1A1A",
  muted: "#5A5650",
  hairline: "#E8E4DC",
  accent: "#E8A020",
  onAccent: "#1A1A1A",
  // The ink hero keeps the same colors in both themes.
  heroBg: "#1A1A1A",
  heroFg: "#F5F0E8",
  heroMuted: "#8A857D",
  // Selection is the page inverted (web `surface-selected`), never the hero.
  selectedBg: "#1A1A1A",
  selectedFg: "#F5F0E8",
  selectedMuted: "#8A857D",
} as const;

export const radius = { sm: 6, md: 12, lg: 16, xl: 28 } as const;

export const fonts = {
  display: "Syne_700Bold",
  displayMedium: "Syne_600SemiBold",
  body: "Inter_400Regular",
  bodyMedium: "Inter_500Medium",
  bodySemi: "Inter_600SemiBold",
} as const;

/** The web `border-structural` utility: 1.5px solid ink. */
export const structural = {
  borderWidth: 1.5,
  borderColor: colors.foreground,
} as const;
