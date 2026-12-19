import type { BottomTabBarProps } from "expo-router/js-tabs";
import { useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { Easing, interpolate, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { tick } from "@/lib/haptics";
import { useAppColorScheme, useThemeColors } from "@/lib/theme";
import { useToastClearance } from "@/lib/toast-clearance";

import type { TabAction } from "./tab-action-shared";

// The website's floating pill: 60 tall and 14 from each side. While the page scrolls down it draws in a little to an
// icons-only pill, as Instagram's bar does.
const BAR_HEIGHT = 60;
const BAR_GAP = 10;
const SIDE = 14;
const SMALL_SIDE = 40;
const SMALL_HEIGHT = 48;
/** How far the bar floats above the screen's bottom edge: low, beside the home indicator rather than above it, as Instagram's sits. */
const lift = (inset: number) => Math.max(BAR_GAP, inset - 14);
const PAD_X = 6;
const PAD_Y = 5;
const EASE = Easing.bezier(0.32, 0.72, 0, 1);
const SHAPE = { duration: 420, easing: EASE };
const GLIDE = { duration: 500, easing: EASE };

// The website's own tab bar lighting, and the same pill as frosted white glass for the light look.
const looks = {
  dark: {
    glass: "linear-gradient(165deg, rgba(255,255,255,0.19), rgba(38,38,38,0.76) 40%, rgba(25,25,25,0.85))",
    edge: "rgba(255,255,255,0.25)",
    shadow: "inset 0 1px 0 rgba(255,255,255,0.3), inset 0 -1px 0 rgba(255,255,255,0.07), 0 16px 40px rgba(0,0,0,0.6)",
    lens: "linear-gradient(180deg, rgba(255,255,255,0.2), rgba(255,255,255,0.07))",
    lensShadow: "inset 0 1px 0 rgba(255,255,255,0.34), inset 0 -1px 0 rgba(255,255,255,0.08), inset 0 0 14px rgba(240,40,60,0.2)",
    on: "rgba(246,246,246,1)",
    off: "rgba(222,224,231,1)",
  },
  light: {
    glass: "linear-gradient(165deg, rgba(255,255,255,0.92), rgba(236,238,244,0.72) 40%, rgba(226,228,236,0.8))",
    edge: "rgba(255,255,255,0.95)",
    shadow: "inset 0 1px 0 rgba(255,255,255,1), inset 0 -1px 0 rgba(255,255,255,0.6), 0 14px 32px rgba(70,76,105,0.22)",
    lens: "linear-gradient(180deg, rgba(255,255,255,0.95), rgba(255,255,255,0.55))",
    lensShadow: "inset 0 1px 0 rgba(255,255,255,1), inset 0 -1px 0 rgba(120,126,150,0.12), 0 2px 8px rgba(70,76,105,0.14)",
    on: "rgba(22,23,29,1)",
    off: "rgba(40,42,52,1)",
  },
};

/** Bottom space a tab screen's scroll content needs to clear the floating tab bar in Quick view. */
export function useTabBarClearance(): number {
  return BAR_HEIGHT + BAR_GAP + lift(useSafeAreaInsets().bottom);
}

type Scroller = { scrollTop: number; scrollHeight: number; clientHeight: number };
/** True while the page is being scrolled down, false again when it scrolls up or reaches either end: the website's shrink rule. */
function useScrollingDown() {
  const [down, setDown] = useState(false);
  useEffect(() => {
    const seen = new WeakMap<object, number>();
    const onScroll = (e: Event) => {
      const el = (e.target === document ? document.scrollingElement : e.target) as (Scroller & object) | null;
      if (!el || typeof el.scrollTop !== "number") return;
      const before = seen.get(el);
      seen.set(el, el.scrollTop);
      if (before === undefined) return;
      const moved = el.scrollTop - before;
      // Sideways rails report no vertical movement and leave the bar alone.
      if (Math.abs(moved) < 2) return;
      const atEnd = el.scrollTop <= 4 || el.scrollTop + el.clientHeight >= el.scrollHeight - 4;
      setDown(moved > 0 && !atEnd);
    };
    window.addEventListener("scroll", onScroll, true);
    return () => window.removeEventListener("scroll", onScroll, true);
  }, []);
  return down;
}

/**
 * Quick view's tab bar, drawn as the website's floating glass pill: one glass lens glides to the open tab,
 * follows a finger dragged along the bar, and the bar shrinks to icons while the page scrolls down.
 */
export function FloatingTabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps & { action?: TabAction }) {
  const colors = useThemeColors();
  const scheme = useAppColorScheme();
  const look = looks[scheme];
  const insets = useSafeAreaInsets();
  useToastClearance(BAR_HEIGHT + BAR_GAP + lift(insets.bottom) - insets.bottom);
  const routes = state.routes.filter((r) => {
    const o = descriptors[r.key].options as { href?: string | null; tabBarItemStyle?: { display?: string } };
    return o.href !== null && o.tabBarItemStyle?.display !== "none";
  });
  const count = routes.length || 1;
  const active = Math.max(0, routes.findIndex((r) => state.routes[state.index]?.key === r.key));
  const scrollingDown = useScrollingDown();

  const width = useSharedValue(0);
  const place = useSharedValue(active);
  const small = useSharedValue(0);
  const dragging = useSharedValue(false);
  useEffect(() => {
    place.value = withTiming(active, GLIDE);
  }, [active, place]);
  // A new tab opens with the full bar.
  const [held, setHeld] = useState(active);
  const compact = scrollingDown && held === active;
  useEffect(() => {
    if (!scrollingDown) setHeld(active);
  }, [scrollingDown, active]);
  useEffect(() => {
    small.value = withTiming(compact ? 1 : 0, SHAPE);
  }, [compact, small]);

  const open = (index: number) => {
    const route = routes[index];
    if (!route) return;
    const focused = index === active;
    const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
    if (!focused) tick();
    if (!focused && !event.defaultPrevented) navigateToTab(route.key);
    setHeld(index);
  };

  // The browser also reports a click when a drag is let go; that click must not undo the drag.
  const draggedAt = useRef(0);
  const land = (index: number) => {
    draggedAt.current = Date.now();
    open(index);
  };
  const press = (index: number) => {
    if (Date.now() - draggedAt.current > 400) open(index);
  };

  const drag = Gesture.Pan()
    .activeOffsetX([-8, 8])
    .failOffsetY([-14, 14])
    .onStart(() => {
      dragging.value = true;
    })
    .onUpdate((e) => {
      const tab = (width.value - PAD_X * 2) / count;
      if (tab <= 0) return;
      place.value = Math.min(count - 1, Math.max(0, (e.x - PAD_X) / tab - 0.5));
    })
    .onFinalize(() => {
      // Letting go, however the drag ends, settles the lens on the nearest tab and opens it.
      if (!dragging.value) return;
      dragging.value = false;
      const index = Math.round(place.value);
      place.value = withTiming(index, { duration: 260, easing: EASE });
      runOnJS(land)(index);
    });

  const base = lift(insets.bottom);
  const barStyle = useAnimatedStyle(() => ({
    left: interpolate(small.value, [0, 1], [SIDE, SMALL_SIDE]),
    right: interpolate(small.value, [0, 1], [SIDE, SMALL_SIDE]),
    height: interpolate(small.value, [0, 1], [BAR_HEIGHT, SMALL_HEIGHT]),
    bottom: base + interpolate(small.value, [0, 1], [0, (BAR_HEIGHT - SMALL_HEIGHT) / 4]),
  }));
  const lensStyle = useAnimatedStyle(() => {
    const tab = Math.max(0, (width.value - PAD_X * 2) / count);
    return { width: tab, opacity: tab ? 1 : 0, transform: [{ translateX: place.value * tab }, { scale: withTiming(dragging.value ? 1.06 : 1, { duration: 180 }) }] };
  });
  const labelStyle = useAnimatedStyle(() => ({ maxHeight: interpolate(small.value, [0, 1], [12, 0]), opacity: interpolate(small.value, [0, 0.55], [1, 0], "clamp"), marginTop: interpolate(small.value, [0, 1], [5, 0]) }));

  return (
    <>
      <GestureDetector gesture={drag}>
        <Animated.View
          accessibilityRole="tablist"
          onLayout={(e) => {
            width.value = e.nativeEvent.layout.width;
          }}
          style={[
            { position: "absolute", flexDirection: "row", paddingHorizontal: PAD_X, paddingVertical: PAD_Y, borderRadius: 999, borderWidth: 1, borderColor: look.edge, boxSizing: "border-box", touchAction: "pan-y" } as object,
            { backgroundImage: look.glass, backdropFilter: "blur(28px) saturate(180%)", boxShadow: look.shadow, userSelect: "none" } as object,
            barStyle,
          ]}
        >
          <Animated.View pointerEvents="none" style={[{ position: "absolute", left: PAD_X - 1, top: PAD_Y - 1, bottom: PAD_Y - 1, borderRadius: 999, backgroundImage: look.lens, boxShadow: look.lensShadow } as object, lensStyle]} />
          {routes.map((route, index) => {
            const { options } = descriptors[route.key];
            const focused = index === active;
            const label = typeof options.tabBarLabel === "string" ? options.tabBarLabel : (options.title ?? route.name);
            return (
              <Pressable
                key={route.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: focused }}
                aria-selected={focused}
                accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
                onPress={() => press(index)}
                style={{ flex: 1, minWidth: 0, alignItems: "center", justifyContent: "center", borderRadius: 999 }}
              >
                <View style={[{ transform: [{ scale: focused ? 1.08 : 1 }] }, focused ? ({ filter: scheme === "dark" ? `drop-shadow(0 0 6px ${colors.primary})` : "none", transitionProperty: "transform", transitionDuration: "420ms" } as object) : null]}>
                  {options.tabBarIcon?.({ focused, color: focused ? colors.primary : look.off, size: 22 })}
                </View>
                <Animated.View style={[{ overflow: "hidden" }, labelStyle]}>
                  <Text numberOfLines={1} style={{ fontFamily: focused ? "Inter_600SemiBold" : "Inter_500Medium", fontSize: 9.6, lineHeight: 12, color: focused ? look.on : look.off }}>
                    {label}
                  </Text>
                </Animated.View>
              </Pressable>
            );
          })}
        </Animated.View>
      </GestureDetector>
    </>
  );
}
