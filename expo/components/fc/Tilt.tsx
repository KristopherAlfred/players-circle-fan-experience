import { LinearGradient } from "expo-linear-gradient";
import { type ReactNode, useRef } from "react";
import { type GestureResponderEvent, type StyleProp, View, type ViewInstance, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";

import { tempo, useReduceMotion } from "@/lib/motion";

const settle = { dampingRatio: 1, duration: tempo.press } as const;

/**
 * The website's mouse tilt, for a finger: the card leans toward where it is touched and a soft sheen follows the touch,
 * then it settles flat. It only watches touches, so taps, links and scrolling behave as before.
 */
export function Tilt({ children, style, radius = 22, max = 7 }: { children: ReactNode; style?: StyleProp<ViewStyle>; radius?: number; max?: number }) {
  const reduceMotion = useReduceMotion();
  const ref = useRef<ViewInstance>(null);
  const box = useRef({ x: 0, y: 0, w: 1, h: 1 });
  const rx = useSharedValue(0);
  const ry = useSharedValue(0);
  const lit = useSharedValue(0);
  const at = useSharedValue(0);
  const wide = useSharedValue(1);

  const lean = (e: GestureResponderEvent) => {
    const { x, y, w, h } = box.current;
    const px = Math.min(1, Math.max(0, (e.nativeEvent.pageX - x) / w));
    const py = Math.min(1, Math.max(0, (e.nativeEvent.pageY - y) / h));
    ry.value = withSpring((px - 0.5) * 2 * max, settle);
    rx.value = withSpring((0.5 - py) * 2 * max, settle);
    at.value = px;
    lit.value = withSpring(1, settle);
  };
  const start = (e: GestureResponderEvent) => {
    if (reduceMotion) return;
    e.persist?.();
    ref.current?.measureInWindow((x, y, w, h) => {
      if (w > 0 && h > 0) {
        box.current = { x, y, w, h };
        wide.value = w;
      }
      lean(e);
    });
  };
  const rest = () => {
    rx.value = withSpring(0, settle);
    ry.value = withSpring(0, settle);
    lit.value = withSpring(0, settle);
  };

  const card = useAnimatedStyle(() => ({ transform: [{ perspective: 700 }, { rotateX: `${rx.value}deg` }, { rotateY: `${ry.value}deg` }, { scale: 1 - lit.value * 0.02 }] }));
  const sheen = useAnimatedStyle(() => ({ opacity: lit.value * 0.5, transform: [{ translateX: (at.value - 0.5) * wide.value * 0.8 }] }));

  return (
    <View ref={ref} style={style} onTouchStart={start} onTouchMove={reduceMotion ? undefined : lean} onTouchEnd={rest} onTouchCancel={rest}>
      <Animated.View style={card}>
        {children}
        <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, borderRadius: radius, overflow: "hidden" }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Animated.View style={[{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0 }, sheen]}>
            <LinearGradient colors={["rgba(255,255,255,0)", "rgba(255,255,255,0.28)", "rgba(255,255,255,0)"]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ flex: 1 }} />
          </Animated.View>
        </View>
      </Animated.View>
    </View>
  );
}
