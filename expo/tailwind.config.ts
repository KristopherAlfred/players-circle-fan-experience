import type { Config } from "tailwindcss";

import { radius } from "./lib/radius";

const { hairlineWidth } = require("nativewind/theme");

const semantic = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}", "./lib/**/*.{js,jsx,ts,tsx}"],
  // Must stay "class": with the default "media", NativeWind's web startup colorScheme.set throws → blank screen.
  // Switch schemes with colorScheme.set from nativewind; never change this flag.
  darkMode: "class",
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        background: semantic("background"),
        foreground: semantic("foreground"),
        card: { DEFAULT: semantic("card"), foreground: semantic("card-foreground") },
        primary: { DEFAULT: semantic("primary"), foreground: semantic("primary-foreground") },
        secondary: { DEFAULT: semantic("secondary"), foreground: semantic("secondary-foreground") },
        muted: { DEFAULT: semantic("muted"), foreground: semantic("muted-foreground") },
        destructive: { DEFAULT: semantic("destructive"), foreground: semantic("destructive-foreground") },
        border: semantic("border"),
        input: semantic("input"),
        // Glass lines and fills that differ by appearance; whole colours, so they carry their own alpha.
        edge: { 15: "var(--edge-15)", 20: "var(--edge-20)", 25: "var(--edge-25)", 30: "var(--edge-30)", 35: "var(--edge-35)", 40: "var(--edge-40)" },
        pane: { 5: "var(--pane-5)", 10: "var(--pane-10)" },
      },
      // Spacing steps (Space and rhythm): gap-item, px-margin, mt-group, pt-pause, …; mirrored as `space` in lib/theme.ts.
      spacing: { inline: "4px", stack: "8px", item: "12px", inset: "16px", margin: "20px", group: "32px", pause: "48px", hero: "96px" },
      // The website's faces: Poppins for headings, Inter for text. One class per weight; never pair with font-bold.
      fontFamily: {
        head: ["Poppins_600SemiBold"], headb: ["Poppins_700Bold"], headi: ["Poppins_700Bold_Italic"], headli: ["Poppins_500Medium_Italic"], headr: ["Poppins_400Regular"],
        body: ["Inter_400Regular"], bodym: ["Inter_500Medium"], bodys: ["Inter_600SemiBold"],
      },
      borderWidth: { hairline: hairlineWidth() },
      height: { hairline: hairlineWidth() },
      borderRadius: {
        control: `${radius.control}px`,
        card: `${radius.card}px`,
        hero: `${radius.hero}px`,
      },
    },
  },
  plugins: [],
} satisfies Config;
