import { LinearGradient } from "expo-linear-gradient";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Platform, type StyleProp, View, type ViewInstance, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";

import { tempo, useReduceMotion } from "@/lib/motion";
import { tone } from "@/lib/theme";

const settle = { dampingRatio: 1, duration: tempo.press } as const;
const web = Platform.OS === "web";
const fill = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const;
// A finger that rests on a card tilts it; one that is already moving is scrolling and leaves the card flat.
const HOLD_MS = 90;
const SCROLL_SLOP = 10;
const LEAN_REACH = 32;
type Point = { nativeEvent: { pageX: number; pageY: number } };

/**
 * The website's glass tilt: the card leans toward the pointer and a soft sheen follows it, then it settles flat.
 * A mouse tilts it by hovering (Quick view, iPad pointer); a finger tilts it once it rests on the card.
 * It only watches, so taps, links and scrolling behave as before, and the sheen is only built for a card that was touched.
 */
export function Tilt({ children, style, radius = 22, max = 8, lift = 0, rim: edge = true, stretch }: { children: ReactNode; /** The card fills the space `style` gives it. */ stretch?: boolean; style?: StyleProp<ViewStyle>; radius?: number; max?: number; lift?: number; /** False where artwork stands in front of the card edge. */ rim?: boolean }) {
  const reduceMotion = useReduceMotion();
  const ref = useRef<ViewInstance>(null);
  const box = useRef<{ x: number; y: number; w: number; h: number } | null>(null);
  const live = useRef(false);
  const from = useRef<{ x: number; y: number } | null>(null);
  const hold = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [used, setUsed] = useState(false);
  const rx = useSharedValue(0);
  const ry = useSharedValue(0);
  const lit = useSharedValue(0);
  const at = useSharedValue(0.5);
  const wide = useSharedValue(1);

  const lean = (pageX: number, pageY: number) => {
    const b = box.current;
    if (!b) return;
    const px = Math.min(1, Math.max(0, (pageX - b.x) / b.w));
    const py = Math.min(1, Math.max(0, (pageY - b.y) / b.h));
    ry.value = withSpring((px - 0.5) * 2 * max, settle);
    rx.value = withSpring((0.5 - py) * 2 * max, settle);
    at.value = px;
    lit.value = withSpring(1, settle);
  };
  // The card's place on screen is read once as the pointer arrives, so following it costs nothing.
  const begin = (pageX: number, pageY: number) => {
    live.current = true;
    setUsed(true);
    ref.current?.measureInWindow((x, y, w, h) => {
      // The pointer may have left before the answer came.
      if (!live.current) return;
      if (w > 0 && h > 0) {
        box.current = { x, y, w, h };
        wide.value = w;
      }
      lean(pageX, pageY);
    });
  };
  const rest = () => {
    if (hold.current) clearTimeout(hold.current);
    hold.current = null;
    from.current = null;
    if (!live.current) return;
    live.current = false;
    box.current = null;
    rx.value = withSpring(0, settle);
    ry.value = withSpring(0, settle);
    lit.value = withSpring(0, settle);
  };
  useEffect(() => () => {
    if (hold.current) clearTimeout(hold.current);
  }, []);

  const hover = (e: Point) => {
    if (reduceMotion) return;
    if (box.current) lean(e.nativeEvent.pageX, e.nativeEvent.pageY);
    else if (!live.current) begin(e.nativeEvent.pageX, e.nativeEvent.pageY);
  };
  const press = (e: Point) => {
    if (reduceMotion) return;
    const { pageX, pageY } = e.nativeEvent;
    from.current = { x: pageX, y: pageY };
    if (hold.current) clearTimeout(hold.current);
    hold.current = setTimeout(() => {
      hold.current = null;
      if (from.current) begin(pageX, pageY);
    }, HOLD_MS);
  };
  const drag = (e: Point) => {
    const f = from.current;
    if (!f) return;
    const { pageX, pageY } = e.nativeEvent;
    const moved = Math.max(Math.abs(pageX - f.x), Math.abs(pageY - f.y));
    if (moved > (live.current ? LEAN_REACH : SCROLL_SLOP)) rest();
    else if (box.current) lean(pageX, pageY);
  };

  const card = useAnimatedStyle(() => ({ transform: [{ perspective: 800 }, { translateY: -lift * lit.value }, { rotateX: `${rx.value}deg` }, { rotateY: `${ry.value}deg` }] }));
  const sheen = useAnimatedStyle(() => ({ opacity: lit.value * 0.55, transform: [{ translateX: (at.value - 0.5) * wide.value * 0.8 }] }));
  const rim = useAnimatedStyle(() => ({ opacity: lit.value }));
  // A browser reports the mouse as pointer events; a phone reports the finger as touches.
  const watch = web ? { onPointerEnter: hover, onPointerMove: hover, onPointerLeave: rest, onPointerCancel: rest } : { onTouchStart: press, onTouchMove: drag, onTouchEnd: rest, onTouchCancel: rest };

  return (
    <View ref={ref} style={style} {...watch}>
      <Animated.View style={stretch ? [{ flex: 1 }, card] : card}>
        {children}
        {used ? (
          <View pointerEvents="none" style={[fill, { borderRadius: radius, overflow: "hidden" }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Animated.View style={[fill, sheen]}>
              <LinearGradient colors={[tone.none, tone.shine, tone.sheen, tone.shine, tone.none]} locations={[0.12, 0.3, 0.42, 0.54, 0.72]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0.6 }} style={{ flex: 1 }} />
            </Animated.View>
            {/* The brighter glass edge the website shows under the pointer. */}
            {edge ? <Animated.View style={[fill, { borderRadius: radius, borderWidth: 1, borderColor: tone.rimBright }, rim]} /> : null}
          </View>
        ) : null}
      </Animated.View>
    </View>
  );
}
