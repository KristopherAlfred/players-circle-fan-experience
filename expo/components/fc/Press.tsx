import type { ComponentProps } from "react";
import { type GestureResponderEvent, Pressable as Base } from "react-native";

import { tick } from "@/lib/haptics";

/** The app's button: every press gives the light tap vibration (owner asked for it on every button). */
export function Pressable({ onPress, ...rest }: ComponentProps<typeof Base>) {
  return (
    <Base
      {...rest}
      onPress={
        onPress
          ? (e: GestureResponderEvent) => {
              tick();
              onPress(e);
            }
          : undefined
      }
    />
  );
}
