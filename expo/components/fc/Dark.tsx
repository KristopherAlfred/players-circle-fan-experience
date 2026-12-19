import { vars } from "nativewind";
import { View, type ViewProps } from "react-native";

import { SchemeOverride } from "@/lib/theme";

// The dark look's tokens (global.css `.dark:root`), set again on a subtree.
export const darkVars = vars({
  "--background": "9 9 11",
  "--foreground": "255 255 255",
  "--card": "21 21 24",
  "--card-foreground": "255 255 255",
  "--secondary": "31 31 35",
  "--secondary-foreground": "255 255 255",
  "--muted": "31 31 35",
  "--muted-foreground": "161 161 170",
  "--destructive": "255 69 58",
  "--destructive-foreground": "0 0 0",
  "--border": "42 42 47",
  "--input": "31 31 35",
  "--edge-15": "rgba(255, 255, 255, 0.15)",
  "--edge-20": "rgba(255, 255, 255, 0.2)",
  "--edge-25": "rgba(255, 255, 255, 0.25)",
  "--edge-30": "rgba(255, 255, 255, 0.3)",
  "--edge-35": "rgba(255, 255, 255, 0.35)",
  "--edge-40": "rgba(255, 255, 255, 0.4)",
  "--pane-5": "rgba(255, 255, 255, 0.05)",
  "--pane-10": "rgba(255, 255, 255, 0.1)",
});

/**
 * A view whose contents sit on a photo, a film, a red fill or dark glass: inside it words, icons and glass draw
 * their dark-look form in either look, so they stay readable in light mode. `when={false}` leaves the look alone.
 */
export function Dark({ when = true, style, ...rest }: ViewProps & { when?: boolean }) {
  return (
    <SchemeOverride.Provider value={when ? "dark" : null}>
      <View {...rest} style={when ? [style, darkVars] : style} />
    </SchemeOverride.Provider>
  );
}
