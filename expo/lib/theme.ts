import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
// FanCircle: the arena at night. Scoreboard black with the arena's red light, the same in both appearances.
export const palette = {
  light: {
    background: "#09090b",
    foreground: "#ffffff",
    card: "#151518",
    cardForeground: "#ffffff",
    primary: "#e0282d",
    primaryForeground: "#ffffff",
    secondary: "#1f1f23",
    secondaryForeground: "#ffffff",
    muted: "#1f1f23",
    mutedForeground: "#a1a1aa",
    destructive: "#ff453a",
    destructiveForeground: "#000000",
    border: "#2a2a2f",
    input: "#1f1f23",
  },
  dark: {
    background: "#09090b",
    foreground: "#ffffff",
    card: "#151518",
    cardForeground: "#ffffff",
    primary: "#e0282d",
    primaryForeground: "#ffffff",
    secondary: "#1f1f23",
    secondaryForeground: "#ffffff",
    muted: "#1f1f23",
    mutedForeground: "#a1a1aa",
    destructive: "#ff453a",
    destructiveForeground: "#000000",
    border: "#2a2a2f",
    input: "#1f1f23",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  // FanCircle is the arena at night in both appearances, so every part draws its dark form.
  return "dark";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};

// The website's glass lighting, the same in both appearances: rims, sheens and the team light on the matchup cards.
export const tone = {
  night: "#0a0b12",
  clear: "rgba(10,11,18,0)",
  veil: "rgba(10,11,18,0.9)",
  rim: "rgba(255,255,255,0.24)",
  rimSoft: "rgba(255,255,255,0.12)",
  rimBright: "rgba(255,255,255,0.45)",
  silver: "rgba(227,229,234,0.6)",
  shine: "rgba(255,255,255,0.1)",
  sheen: "rgba(255,255,255,0.3)",
  none: "rgba(255,255,255,0)",
  // Miami green on the left, Texas Tech red on the right.
  homeRim: "rgba(78,226,122,0.95)",
  homeWash: "rgba(0,96,40,0.42)",
  awayRim: "rgba(255,59,78,0.98)",
  awayWash: "rgba(140,14,26,0.5)",
  // The plain matchup card: blue to violet to red.
  blueWash: "rgba(20,52,150,0.55)",
  violetWash: "rgba(110,22,120,0.5)",
  blueRim: "rgba(90,140,255,0.9)",
  violetRim: "rgba(190,90,230,0.85)",
  redTop: "#f0364a",
  redDeep: "#a90f1f",
  redGlow: "rgba(224,40,45,0.55)",
  redWash: "rgba(224,40,45,0.22)",
  // Players Circle gold, and the game pages' red glass.
  gold: "#ffd27a",
  goldWash: "rgba(255,200,90,0.16)",
  redGlass: "rgba(255,60,80,0.34)",
  redBar: "#ff3b3b",
  redBarDeep: "#b30000",
  floor: "rgba(9,9,11,0.3)",
  black: "rgba(9,9,11,1)",
  // The intro film's own black, so no seam shows around it.
  pitch: "rgba(0,0,0,1)",
  shade: "rgba(9,9,11,0.92)",
  shadeSoft: "rgba(9,9,11,0.5)",
} as const;
