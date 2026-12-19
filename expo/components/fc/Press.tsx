import type { ComponentProps } from "react";
import { type GestureResponderEvent, Pressable as Base } from "react-native";

import { hold, tick } from "@/lib/haptics";
import { type Peek, peekFrom, showPeek, wordsIn } from "@/lib/peek";

type Props = ComponentProps<typeof Base> & {
  /** What a press-and-hold shows. Left out, it is built from the button's label; `false` turns the hold off. */
  peek?: Partial<Peek> | false;
};

/**
 * The app's button: every press gives the light tap vibration, and holding one down
 * gives a firmer one and shows more about it (owner asked for both on every button).
 */
export function Pressable({ onPress, onLongPress, peek, ...rest }: Props) {
  const held =
    onLongPress ??
    (peek === false || !onPress || rest.disabled
      ? undefined
      : () => {
          const base = peekFrom({
            label: rest.accessibilityLabel,
            hint: rest.accessibilityHint,
            role: rest.accessibilityRole,
            words: () => wordsIn(typeof rest.children === "function" ? null : rest.children),
          });
          const title = (peek && peek.title) || base?.title;
          // A button that says nothing about itself has nothing to show.
          if (!title) return;
          hold();
          // The preview's button does what a tap would have done.
          showPeek({
            ...base,
            ...peek,
            title,
            open: (peek && peek.open) || (() => onPress(undefined as unknown as GestureResponderEvent)),
          });
        });
  return (
    <Base
      delayLongPress={380}
      {...rest}
      onLongPress={held}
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
