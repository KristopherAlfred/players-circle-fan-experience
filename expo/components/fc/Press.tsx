import { type Href, router } from "expo-router";
import { type ComponentProps, useEffect, useRef } from "react";
import { type GestureResponderEvent, Platform, Pressable as Base } from "react-native";

import { hold, tick } from "@/lib/haptics";
import { pageFor, showPeek, toOf } from "@/lib/peek";

type Props = ComponentProps<typeof Base> & {
  /** The page a press-and-hold previews, when the button cannot say it itself; `false` turns the hold off. */
  peek?: string | false;
  /** Set by a surrounding `Link`. */
  href?: unknown;
};

const HOLD_MS = 380;
// Only Quick view has a page to listen on; the phone's type check has no DOM types.
type Happening = { clientX: number; clientY: number; stopPropagation(): void; preventDefault(): void };
type Listen = (type: string, listener: (e: Happening) => void, capture: boolean) => void;
const page = globalThis as unknown as { addEventListener: Listen; removeEventListener: Listen };

/**
 * The app's button: every press gives the light tap vibration, and holding one that opens
 * a page gives a firmer one and shows that page in a small preview (owner request).
 */
export function Pressable({ onPress, onLongPress, peek, ...rest }: Props) {
  const linked = typeof rest.href === "string" ? rest.href : undefined;
  const to = peek === false || rest.disabled ? undefined : (peek ?? toOf(onPress) ?? linked);
  const held =
    onLongPress ??
    (to && pageFor(to)
      ? () => {
          hold();
          showPeek({ to, open: toOf(onPress) === to && onPress ? () => onPress(undefined as unknown as GestureResponderEvent) : () => router.push(to as Href) });
        }
      : undefined);
  // In a browser a sliding row takes the press away before it counts as a hold, so Quick view times the hold itself,
  // watching the whole page for the release: a tilting card can slip from under a still pointer.
  const end = useRef<(() => void) | null>(null);
  const latest = useRef(held);
  latest.current = held;
  useEffect(() => () => end.current?.(), []);
  const timed =
    Platform.OS === "web" && held && !onLongPress
      ? {
          onPointerDown: (e: { nativeEvent: { clientX: number; clientY: number } }) => {
            end.current?.();
            const { clientX: x, clientY: y } = e.nativeEvent;
            const timer = setTimeout(() => {
              stop();
              latest.current?.({} as GestureResponderEvent);
              // Letting go after a hold must not also count as a tap on the button.
              const eat = (click: Happening) => {
                click.stopPropagation();
                click.preventDefault();
              };
              const done = () => {
                page.removeEventListener("pointerup", done, true);
                setTimeout(() => page.removeEventListener("click", eat, true), 0);
              };
              page.addEventListener("click", eat, true);
              page.addEventListener("pointerup", done, true);
            }, HOLD_MS);
            // A pointer that travels is a swipe or a scroll, not a hold.
            const moved = (m: Happening) => {
              if (Math.abs(m.clientX - x) > 8 || Math.abs(m.clientY - y) > 8) stop();
            };
            const stop = () => {
              clearTimeout(timer);
              page.removeEventListener("pointerup", stop, true);
              page.removeEventListener("pointercancel", stop, true);
              page.removeEventListener("pointermove", moved, true);
              end.current = null;
            };
            page.addEventListener("pointerup", stop, true);
            page.addEventListener("pointercancel", stop, true);
            page.addEventListener("pointermove", moved, true);
            end.current = stop;
          },
        }
      : null;
  return (
    <Base
      delayLongPress={HOLD_MS}
      {...rest}
      {...timed}
      onLongPress={timed ? undefined : held}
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
