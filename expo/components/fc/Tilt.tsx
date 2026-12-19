import { LinearGradient } from "expo-linear-gradient";
import { type ReactNode, useRef } from "react";
import { Platform, type StyleProp, View, type ViewInstance, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";

import { tempo, useReduceMotion } from "@/lib/motion";

const settle = { dampingRatio: 1, duration: tempo.press } as const;
const web = Platform.OS === "web";
type Point = { nativeEvent: { pageX: number; pageY: number } };

/**
 * The website's glass tilt: the card leans toward the pointer and a soft sheen follows it, then it settles flat.
 * A mouse tilts it by hovering (Quick view, iPad pointer); a finger tilts it while it touches the card.
 * It only watches, so taps, links and scrolling behave as before.
 */
export function Tilt({ children, style, radius = 22, max = 8, lift = 0, rim: edge = true }: { children: ReactNode; style?: StyleProp<ViewStyle>; radius?: number; max?: number; lift?: number; /** False where artwork stands in front of the card edge. */ rim?: boolean }) {
  const reduceMotion = useReduceMotion();
  const ref = useRef<ViewInstance>(null);
  const box = useRef<{ x: number; y: number; w: number; h: number } | null>(null);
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
  const start = (e: Point) => {
    if (reduceMotion) return;
    const { pageX, pageY } = e.nativeEvent;
    ref.current?.measureInWindow((x, y, w, h) => {
      if (w > 0 && h > 0) {
        box.current = { x, y, w, h };
        wide.value = w;
      }
      lean(pageX, pageY);
    });
  };
  const follow = (e: Point) => {
    if (reduceMotion) return;
    if (box.current) lean(e.nativeEvent.pageX, e.nativeEvent.pageY);
    else start(e);
  };
  const rest = () => {
    box.current = null;
    rx.value = withSpring(0, settle);
    ry.value = withSpring(0, settle);
    lit.value = withSpring(0, settle);
  };

  const card = useAnimatedStyle(() => ({ transform: [{ perspective: 800 }, { translateY: -lift * lit.value }, { rotateX: `${rx.value}deg` }, { rotateY: `${ry.value}deg` }] }));
  const sheen = useAnimatedStyle(() => ({ opacity: lit.value * 0.55, transform: [{ translateX: (at.value - 0.5) * wide.value * 0.8 }] }));
  const rim = useAnimatedStyle(() => ({ opacity: lit.value }));
  // A browser reports the mouse as pointer events; a phone reports the finger as touches.
  const watch = web ? { onPointerEnter: start, onPointerMove: follow, onPointerLeave: rest, onPointerCancel: rest } : { onTouchStart: start, onTouchMove: follow, onTouchEnd: rest, onTouchCancel: rest };

  return (
    <View ref={ref} style={style} {...watch}>
      <Animated.View style={card}>
        {children}
        <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, borderRadius: radius, overflow: "hidden" }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Animated.View style={[{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0 }, sheen]}>
            <LinearGradient colors={["rgba(255,255,255,0)", "rgba(255,255,255,0.05)", "rgba(255,255,255,0.3)", "rgba(255,255,255,0.05)", "rgba(255,255,255,0)"]} locations={[0.12, 0.3, 0.42, 0.54, 0.72]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0.6 }} style={{ flex: 1 }} />
          </Animated.View>
          {/* The brighter glass edge the website shows under the pointer. */}
          {edge ? <Animated.View style={[{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0, borderRadius: radius, borderWidth: 1, borderColor: "rgba(255,255,255,0.5)" }, rim]} /> : null}
        </View>
      </Animated.View>
    </View>
  );
}
