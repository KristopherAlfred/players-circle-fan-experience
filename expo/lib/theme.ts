import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme } from "nativewind";
import { createContext, useContext } from "react";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

import { useLook } from "./appearance";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
// FanCircle: the arena at night (dark, the look it opens in) and in daylight (light: frosted white glass on pale grey).
export const palette = {
  light: {
    background: "#e8e9ef",
    foreground: "#16171d",
    card: "#ffffff",
    cardForeground: "#16171d",
    primary: "#e0282d",
    primaryForeground: "#ffffff",
    secondary: "#dddfe7",
    secondaryForeground: "#16171d",
    muted: "#dbdde5",
    mutedForeground: "#585c69",
    destructive: "#cc141e",
    destructiveForeground: "#ffffff",
    border: "#c9ccd7",
    input: "#f3f4f8",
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

/** Set by `Dark` around a photo, a film or a red button: everything inside draws its dark form in either look. */
export const SchemeOverride = createContext<ColorScheme | null>(null);

// The fan's choice in Profile (lib/appearance.ts), which also drives NativeWind's store, so hook colors and utilities agree.
export function useAppColorScheme(): ColorScheme {
  const over = useContext(SchemeOverride);
  const look = useLook();
  return over ?? look;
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

// The website's glass lighting: rims, sheens and the team light on the matchup cards. The same in both looks, because
// it is only drawn over photos, films, red fills and the dark matchup cards; what changes with the look is in `stageGlass`.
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
const night = {
  night: "rgba(7,8,13,1)",
  rim: ["rgba(255,255,255,0.96)", "rgba(236,241,250,0.6)", "rgba(255,255,255,0.18)", "rgba(255,255,255,0.1)", "rgba(255,255,255,0.42)", "rgba(255,182,178,0.8)"],
  rimAt: [0, 0.13, 0.4, 0.64, 0.87, 1],
  rimSoft: ["rgba(255,255,255,0.78)", "rgba(236,241,250,0.42)", "rgba(255,255,255,0.13)", "rgba(255,255,255,0.1)", "rgba(255,255,255,0.3)", "rgba(250,186,182,0.6)"],
  rimSoftAt: [0, 0.16, 0.46, 0.68, 0.88, 1],
  dusk: ["rgba(4,5,12,0)", "rgba(4,5,12,0)", "rgba(4,5,12,0.58)", "rgba(3,4,10,0.95)", "rgba(3,4,10,0.95)"],
  duskAt: [0, 0.34, 0.62, 0.9, 1],
  duskFloor: ["rgba(4,5,12,0)", "rgba(4,5,12,0)", "rgba(4,5,12,0.35)"],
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
  floorFade: ["rgba(3,4,7,1)", "rgba(3,4,7,1)", "rgba(3,4,7,0.9)", "rgba(3,4,7,0.6)", "rgba(3,4,7,0.1)"],
  floorFadeAt: [0, 0.18, 0.4, 0.72, 1],
  floorLine: ["rgba(255,255,255,0)", "rgba(255,255,255,0.26)", "rgba(255,255,255,0)"],
  dot: "rgba(255,255,255,0.32)",
  dotGlow: "0px 0px 8px rgba(255,255,255,0.7)",
  textShadow: "rgba(0,0,0,0.7)",
  avatarGlow: "0px 0px 12px rgba(240,54,74,0.7), 0px 0px 0px 1px rgba(240,54,74,0.5)",
  button: "rgba(14,15,22,0.7)",
  buttonShadow: "inset 0px 1px 0px rgba(255,255,255,0.22), 0px 6px 14px rgba(0,0,0,0.5)",
  edge: "rgba(255,255,255,0.2)",
  // Width of the clear rim on the front and the side cards.
  rimW: [1.5, 1.1],
  // How strongly the front and the side cards show in the floor.
  floorShow: [0.62, 0.48],
  // How far the pane's side wall shows beside a turned card: smoked glass with a bright edge (owner request; the website has none).
  slab: 9,
  // How far the wall shows beside and below the front card, which faces the fan head-on.
  slabFront: [4, 8],
  slabFill: ["rgba(236,240,250,0.74)", "rgba(132,138,160,0.6)", "rgba(58,62,80,0.72)"],
  slabEdge: "rgba(255,255,255,0.62)",
  ink: "#ffffff",
  dotOn: "#ffffff",
  logo: "logo",
  // Every other screen: the red wash over the page and the shade that keeps the bar readable.
  wash: ["rgba(110,18,22,0.55)", "rgba(110,18,22,0)", "rgba(110,18,22,0)", "rgba(110,18,22,0.22)"],
  barShade: ["rgba(9,9,11,0.92)", "rgba(9,9,11,0.5)", "rgba(10,11,18,0)"],
} as const;

type Widen<T> = T extends string ? string : T extends number ? number : T extends (...args: never[]) => unknown ? T : { [K in keyof T]: Widen<T[K]> };
export type StageGlass = Widen<typeof night>;

// The same stage in daylight (owner's reference): frosted white glass with real thickness, on pale grey.
const day: StageGlass = {
  night: "rgba(214,217,226,1)",
  rim: ["rgba(255,255,255,1)", "rgba(255,255,255,0.88)", "rgba(255,255,255,0.66)", "rgba(255,255,255,0.62)", "rgba(255,255,255,0.8)", "rgba(255,206,206,0.96)"],
  rimAt: [0, 0.13, 0.4, 0.64, 0.87, 1],
  rimSoft: ["rgba(255,255,255,0.96)", "rgba(255,255,255,0.8)", "rgba(255,255,255,0.58)", "rgba(255,255,255,0.54)", "rgba(255,255,255,0.72)", "rgba(255,210,210,0.9)"],
  rimSoftAt: [0, 0.16, 0.46, 0.68, 0.88, 1],
  dusk: ["rgba(20,10,14,0)", "rgba(20,10,14,0)", "rgba(20,10,14,0.3)", "rgba(20,10,14,0.56)", "rgba(20,10,14,0.56)"],
  duskAt: [0, 0.4, 0.66, 0.9, 1],
  duskFloor: ["rgba(228,230,237,0)", "rgba(228,230,237,0)", "rgba(228,230,237,0.3)"],
  backdrop: ["rgba(239,240,245,1)", "rgba(229,231,238,1)", "rgba(226,228,236,1)", "rgba(232,233,239,1)"],
  backdropAt: [0, 0.38, 0.6, 1],
  backdropRed: ["rgba(224,40,45,0.06)", "rgba(224,40,45,0)"],
  backdropBlue: ["rgba(120,150,230,0)", "rgba(120,150,230,0.08)"],
  sheen: ["rgba(255,255,255,0.3)", "rgba(255,255,255,0.08)", "rgba(255,255,255,0)", "rgba(255,255,255,0)", "rgba(255,255,255,0.06)", "rgba(255,255,255,0.14)"],
  sheenAt: [0, 0.16, 0.29, 0.72, 0.88, 1],
  redCorner: ["rgba(238,60,70,0)", "rgba(238,60,70,0)", "rgba(238,60,70,0.2)"],
  blueCorner: ["rgba(255,255,255,0.26)", "rgba(255,255,255,0)", "rgba(255,255,255,0)"],
  glint: night.glint,
  bevel: "inset 0px 1.5px 1px rgba(255,255,255,0.98), inset 1.5px 0px 1px rgba(255,255,255,0.75), inset 0px -1.5px 1px rgba(255,255,255,0.55), inset -1.5px 0px 1px rgba(255,255,255,0.5), inset 0px 0px 0px 6px rgba(255,255,255,0.1)",
  shadow: "0px 0px 0px 0.5px rgba(255,255,255,0.95), 0px 16px 28px -10px rgba(58,64,96,0.42), 6px 12px 24px -10px rgba(232,52,64,0.34)",
  shadowSide: "0px 0px 0px 0.5px rgba(255,255,255,0.9), 0px 14px 24px -10px rgba(58,64,96,0.36), 4px 9px 18px -9px rgba(232,52,64,0.24)",
  inner: "rgba(255,255,255,0.3)",
  innerDim: "rgba(255,255,255,0.12)",
  floorFade: ["rgba(228,230,237,1)", "rgba(228,230,237,1)", "rgba(228,230,237,0.94)", "rgba(228,230,237,0.72)", "rgba(228,230,237,0.3)"],
  floorFadeAt: [0, 0.48, 0.7, 0.88, 1],
  floorLine: ["rgba(255,255,255,0)", "rgba(255,255,255,0.95)", "rgba(255,255,255,0)"],
  dot: "rgba(22,23,29,0.24)",
  dotGlow: "0px 0px 0px rgba(22,23,29,0)",
  textShadow: "rgba(0,0,0,0.55)",
  avatarGlow: "0px 0px 10px rgba(240,54,74,0.45), 0px 0px 0px 1px rgba(240,54,74,0.5)",
  button: "rgba(255,255,255,0.74)",
  buttonShadow: "inset 0px 1px 0px rgba(255,255,255,1), 0px 6px 14px rgba(70,76,105,0.2)",
  edge: "rgba(255,255,255,0.95)",
  rimW: [4, 3],
  floorShow: [0.5, 0.4],
  slab: 9,
  slabFront: [0, 3],
  slabFill: ["rgba(255,255,255,0.98)", "rgba(214,218,229,0.96)", "rgba(176,182,200,0.96)"],
  slabEdge: "rgba(255,255,255,0.9)",
  ink: "#16171d",
  dotOn: "#16171d",
  logo: "logoDark",
  wash: ["rgba(224,40,45,0.1)", "rgba(224,40,45,0)", "rgba(224,40,45,0)", "rgba(224,40,45,0.05)"],
  barShade: ["rgba(232,233,239,0.94)", "rgba(232,233,239,0.55)", "rgba(232,233,239,0)"],
};

const stages: Record<ColorScheme, StageGlass> = { dark: night, light: day };
/** The Home stage and page lighting for the look in use. */
export const useStageGlass = () => stages[useAppColorScheme()];


/** The colours of the small live playing surfaces: turf, hardwood, ice, lines and the ball. The same in both looks. */
export const pitch = {
  turf: "#2f7d32",
  turfDark: "#276b2b",
  line: "rgba(255,255,255,0.85)",
  lineSoft: "rgba(255,255,255,0.45)",
  wood: "#c98f52",
  woodDark: "#b47a40",
  paint: "rgba(255,255,255,0.14)",
  ice: "#e8f0f6",
  iceRed: "#d6283b",
  iceBlue: "#2b62c4",
  dirt: "#b9834f",
  post: "#f4c93a",
  scrimmage: "#3b8cff",
  gain: "#ffd21f",
  trail: "rgba(255,255,255,0.9)",
  shadow: "rgba(0,0,0,0.45)",
  football: "#8a4b22",
  basketball: "#f08a24",
  puck: "#15161a",
  white: "#ffffff",
  rimRed: "#ff5a3c",
  net: "rgba(255,255,255,0.55)",
  fallbackHome: "#b3202c",
  fallbackAway: "#33415c",
} as const;
