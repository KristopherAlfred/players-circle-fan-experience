import { useIsFocused } from "expo-router";
import { type ReactNode, useEffect } from "react";
import { Platform, useWindowDimensions } from "react-native";
import Animated, { scrollTo, useAnimatedRef, useAnimatedScrollHandler, useFrameCallback, useSharedValue } from "react-native-reanimated";

import { useReduceMotion } from "@/lib/motion";
import { space } from "@/lib/theme";

type Props<T> = {
  data: readonly T[];
  keyExtractor: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  /** Width of one item; the row needs it to know where its loop repeats. */
  itemWidth: number;
  gap?: number;
  /** Points a second. */
  speed?: number;
  accessibilityLabel?: string;
  /** Slide even when the items already fit the screen, repeating them to fill it. */
  always?: boolean;
};

/** The website's sliding row: drifts to the left without stopping, loops, and still follows a finger. No pause control. */
export function DriftRow<T>({ data, keyExtractor, renderItem, itemWidth, gap = space.item, speed = 24, accessibilityLabel, always }: Props<T>) {
  const reduceMotion = useReduceMotion();
  const { width } = useWindowDimensions();
  const one = data.length * (itemWidth + gap);
  // Home's scores keep sliding even with a game or two: the row repeats them until it is wider than the screen, as the website does.
  const fills = always && !reduceMotion && one > 0 ? Math.max(1, Math.ceil(width / one)) : 1;
  const length = one * fills;
  // A row that already fits the screen has nothing to slide past.
  const drifts = !reduceMotion && (length > width || (!!always && one > 0));
  const ref = useAnimatedRef<Animated.ScrollView>();
  const offset = useSharedValue(0);
  const held = useSharedValue(false);
  // A finger or mouse button resting on the row stops it, so a card can be held down.
  const touching = useSharedValue(false);
  const rest = (on: boolean) => () => {
    touching.value = on;
  };
  const period = useSharedValue(0);
  useEffect(() => {
    period.value = drifts ? length : 0;
  }, [drifts, length, period]);

  const frames = useFrameCallback((frame) => {
    if (held.value || touching.value || period.value <= 0) return;
    // A long gap (the app was in the background) moves the row one step, not a leap.
    const passed = Math.min(frame.timeSincePreviousFrame ?? 16, 34);
    offset.value = (offset.value + (speed * passed) / 1000) % period.value;
    scrollTo(ref, offset.value, 0, false);
  }, false);
  // The row only moves on the screen being looked at: a tab left behind does no work.
  const focused = useIsFocused();
  useEffect(() => {
    frames.setActive(drifts && focused);
  }, [frames, drifts, focused]);
  const web = Platform.OS === "web";
  const onScroll = useAnimatedScrollHandler({
    onBeginDrag: () => {
      held.value = true;
    },
    onEndDrag: (e) => {
      if (period.value > 0) offset.value = e.contentOffset.x % period.value;
      held.value = false;
    },
    // A browser sends no drag events: a two-finger scroll shows up as the row being somewhere the drift did not put it.
    onScroll: (e) => {
      if (!web || period.value <= 0 || offset.value < 40) return;
      if (Math.abs(e.contentOffset.x - offset.value) > 16) offset.value = e.contentOffset.x % period.value;
    },
  });

  const unit = fills > 1 ? Array.from({ length: fills }, () => data).flat() : data;
  const items = drifts ? [...unit, ...unit] : data;
  return (
    <Animated.ScrollView
      ref={ref}
      horizontal
      accessibilityLabel={accessibilityLabel}
      showsHorizontalScrollIndicator={false}
      scrollsToTop={false}
      scrollEventThrottle={web ? 16 : 250}
      onScroll={onScroll}
      onTouchStart={rest(true)}
      onTouchEnd={rest(false)}
      onTouchCancel={rest(false)}
      onPointerDown={rest(true)}
      onPointerUp={rest(false)}
      onPointerCancel={rest(false)}
      onPointerLeave={rest(false)}
      contentContainerStyle={{ paddingHorizontal: space.inset, gap }}
    >
      {items.map((item, i) => (
        // The second copy only fills the loop; screen readers get each item once.
        <Animated.View key={`${keyExtractor(item)}-${i}`} accessibilityElementsHidden={i >= data.length} importantForAccessibility={i >= data.length ? "no-hide-descendants" : "auto"}>
          {renderItem(item)}
        </Animated.View>
      ))}
    </Animated.ScrollView>
  );
}
