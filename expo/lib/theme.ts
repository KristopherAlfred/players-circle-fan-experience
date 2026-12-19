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

// The website's carousel glass (.fc-h3d-* in src/styles.css), its oklch colours written as rgba for phones.
export const stageGlass = {
  night: "rgba(7,8,13,1)",
  rim: ["rgba(255,255,255,0.96)", "rgba(236,241,250,0.6)", "rgba(255,255,255,0.18)", "rgba(255,255,255,0.1)", "rgba(255,255,255,0.42)", "rgba(255,182,178,0.8)"],
  rimAt: [0, 0.13, 0.4, 0.64, 0.87, 1],
  rimSoft: ["rgba(255,255,255,0.78)", "rgba(236,241,250,0.42)", "rgba(255,255,255,0.13)", "rgba(255,255,255,0.1)", "rgba(255,255,255,0.3)", "rgba(250,186,182,0.6)"],
  rimSoftAt: [0, 0.16, 0.46, 0.68, 0.88, 1],
  dusk: ["rgba(4,5,12,0)", "rgba(4,5,12,0)", "rgba(4,5,12,0.58)", "rgba(3,4,10,0.95)", "rgba(3,4,10,0.95)"],
  duskAt: [0, 0.34, 0.62, 0.9, 1],
  duskFloor: ["rgba(4,5,12,0)", "rgba(4,5,12,0)", "rgba(4,5,12,0.16)"],
  // Home's own night backdrop on the website.
  backdrop: ["rgba(10,11,18,1)", "rgba(3,3,6,1)", "rgba(5,6,10,1)", "rgba(7,8,13,1)"],
  backdropAt: [0, 0.38, 0.6, 1],
  backdropRed: ["rgba(190,30,45,0.13)", "rgba(190,30,45,0)"],
  backdropBlue: ["rgba(40,80,190,0)", "rgba(40,80,190,0.15)"],
  sheen: ["rgba(255,255,255,0.16)", "rgba(255,255,255,0.035)", "rgba(255,255,255,0)", "rgba(255,255,255,0)", "rgba(255,255,255,0.04)", "rgba(255,255,255,0.08)"],
  sheenAt: [0, 0.16, 0.29, 0.72, 0.88, 1],
  redCorner: ["rgba(238,60,70,0)", "rgba(238,60,70,0)", "rgba(238,60,70,0.26)"],
  blueCorner: ["rgba(205,224,250,0.18)", "rgba(205,224,250,0)", "rgba(205,224,250,0)"],
  glint: (a: number) => ["rgba(255,255,255,0)", `rgba(255,255,255,${a})`, "rgba(255,255,255,0)"] as const,
  bevel: "inset 0px 1.5px 1px rgba(255,255,255,0.62), inset 1.5px 0px 1px rgba(255,255,255,0.34), inset 0px -1.5px 1px rgba(255,255,255,0.2), inset -1.5px 0px 1px rgba(255,255,255,0.18), inset 0px 0px 0px 6px rgba(255,255,255,0.05)",
  shadow: "0px 0px 0px 0.5px rgba(255,255,255,0.2), -1px -2px 6px -3px rgba(255,255,255,0.16), 7px 9px 18px -8px rgba(232,52,64,0.5), 0px 20px 34px rgba(0,0,0,0.78)",
  shadowSide: "0px 0px 0px 0.5px rgba(255,255,255,0.14), -1px -2px 5px -3px rgba(255,255,255,0.12), 5px 7px 14px -7px rgba(232,52,64,0.36), 0px 16px 28px rgba(0,0,0,0.78)",
  inner: "rgba(255,255,255,0.2)",
  innerDim: "rgba(255,255,255,0.075)",
  // Lighter than the website's fade: the owner wants a glossier floor on the phone.
  floorFade: ["rgba(3,4,7,1)", "rgba(3,4,7,1)", "rgba(3,4,7,0.84)", "rgba(3,4,7,0.46)", "rgba(3,4,7,0.04)"],
  floorFadeAt: [0, 0.2, 0.44, 0.74, 1],
  floorShow: 0.9,
  floorShowSide: 0.72,
  floorLine: ["rgba(255,255,255,0)", "rgba(255,255,255,0.4)", "rgba(255,255,255,0)"],
  dot: "rgba(255,255,255,0.32)",
  dotGlow: "0px 0px 8px rgba(255,255,255,0.7)",
  textShadow: "rgba(0,0,0,0.7)",
  avatarGlow: "0px 0px 12px rgba(240,54,74,0.7), 0px 0px 0px 1px rgba(240,54,74,0.5)",
  button: "rgba(14,15,22,0.7)",
  buttonShadow: "inset 0px 1px 0px rgba(255,255,255,0.22), 0px 6px 14px rgba(0,0,0,0.5)",
  edge: "rgba(255,255,255,0.2)",
} as const;
