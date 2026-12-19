import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { Animated, Pressable, type ScrollViewInstance, Text, useWindowDimensions, View } from "react-native";

import { READABLE_WIDTH } from "@/lib/layout";
import { useReduceMotion } from "@/lib/motion";
import type { symbolProps } from "@/lib/symbols";
import { cn } from "@/lib/utils";

import { Icon, scrim } from "./parts";
import { Tilt } from "./Tilt";

export type Way = { key: string; title: string; sf: Parameters<typeof symbolProps>[0]; md: NonNullable<Parameters<typeof symbolProps>[1]>["android"]; photo?: string; open: () => void };

const CARD = 214;
const HEIGHT = 312;
const DWELL = 3800;

/** One carousel card and its floor reflection. Built once: only the scroll position moves it. */
const Card = memo(function Card({ way, i, x, copy }: { way: Way; i: number; x: Animated.Value; /** The outer copies repeat the middle one and are not read out. */ copy: boolean }) {
  const move = useMemo(() => {
    const range = [(i - 1) * CARD, i * CARD, (i + 1) * CARD];
    // The website's stage: neighbours turn sharply inward, sit lower and tuck in beside the front card.
    return {
      scale: x.interpolate({ inputRange: range, outputRange: [0.84, 1, 0.84], extrapolate: "clamp" }),
      rotateY: x.interpolate({ inputRange: range, outputRange: ["70deg", "0deg", "-70deg"], extrapolate: "clamp" }),
      translateX: x.interpolate({ inputRange: range, outputRange: [-62, 0, 62], extrapolate: "clamp" }),
      translateY: x.interpolate({ inputRange: range, outputRange: [10, 0, 10], extrapolate: "clamp" }),
      opacity: x.interpolate({ inputRange: range, outputRange: [0.92, 1, 0.92], extrapolate: "clamp" }),
    };
  }, [i, x]);
  const { scale, rotateY, translateX, translateY, opacity } = move;
  return (
            <Animated.View style={{ width: CARD, opacity, transform: [{ perspective: 900 }, { translateX }, { translateY }, { rotateY }, { scale }] }} accessibilityElementsHidden={copy} importantForAccessibility={copy ? "no-hide-descendants" : "auto"}>
              <Pressable accessibilityRole="button" accessibilityLabel={way.title} onPress={way.open} className="active:opacity-80">
                <Tilt radius={28} max={9}>
                <View className="overflow-hidden rounded-hero border-2 border-foreground/50 bg-card" style={{ height: HEIGHT }}>
                  <Image cachePolicy="memory-disk" source={way.photo} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} contentFit="cover" transition={200} />
                  <LinearGradient colors={scrim} locations={[0.45, 0.75, 1]} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />
                  {/* The second, inner glass edge of the website's cards. */}
                  <View pointerEvents="none" className="rounded-[22px] border border-foreground/25" style={{ position: "absolute", top: 5, left: 5, right: 5, bottom: 5 }} />
                  <View className="flex-1 items-center justify-end gap-inline p-inset">
                    <Icon sf={way.sf} md={way.md} size={26} />
                    <Text className="text-center font-head text-[20px] leading-[26px] text-foreground">{way.title}</Text>
                  </View>
                </View>
                </Tilt>
              </Pressable>
              {/* The card mirrored in the floor, fading into the black. */}
              <View pointerEvents="none" className="mt-inline overflow-hidden rounded-card" style={{ height: 52, opacity: 0.5 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                <Image cachePolicy="memory-disk" source={way.photo} blurRadius={6} style={{ position: "absolute", top: 0, left: 0, right: 0, height: HEIGHT, transform: [{ scaleY: -1 }] }} contentFit="cover" />
                <LinearGradient colors={["rgba(9,9,11,0.3)", "rgba(9,9,11,1)"]} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />
              </View>
            </Animated.View>
  );
});

/** The website's Home carousel: one tall glass card in the middle, its neighbours turned away, sliding left on its own. */
export function Carousel({ ways }: { ways: readonly Way[] }) {
  const { width } = useWindowDimensions();
  const reduceMotion = useReduceMotion();
  const side = (Math.min(width, READABLE_WIDTH) - CARD) / 2;
  const x = useRef(new Animated.Value(0)).current;
  const scroller = useRef<ScrollViewInstance>(null);
  const n = ways.length;
  // Three copies in a row, resting on the middle one, so there is always a card on both sides.
  const loop = [...ways, ...ways, ...ways];
  const at = useRef(n);
  const held = useRef(false);
  const [index, setIndex] = useState(0);

  const jump = (i: number) => {
    at.current = i;
    scroller.current?.scrollTo({ x: i * CARD, y: 0, animated: false });
  };
  // Back onto the middle copy, showing the same card, once the carousel rests on an outer one.
  const recenter = () => {
    const i = at.current;
    if (i < n || i >= 2 * n) jump((i % n) + n);
  };
  useEffect(() => {
    jump(n);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);

  useEffect(() => {
    if (reduceMotion) return;
    const timer = setInterval(() => {
      if (held.current) return;
      recenter();
      scroller.current?.scrollTo({ x: (at.current + 1) * CARD, y: 0, animated: true });
    }, DWELL);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduceMotion, n]);

  return (
    <View accessibilityLabel="What's on FanCircle">
      <Animated.ScrollView
        ref={scroller}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={CARD}
        decelerationRate="fast"
        scrollsToTop={false}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x } } }], {
          useNativeDriver: true,
          listener: (e: { nativeEvent: { contentOffset: { x: number } } }) => {
            const i = Math.round(e.nativeEvent.contentOffset.x / CARD);
            if (i === at.current) return;
            at.current = i;
            setIndex(((i % n) + n) % n);
          },
        })}
        onScrollBeginDrag={() => { held.current = true; }}
        onMomentumScrollEnd={() => {
          held.current = false;
          recenter();
        }}
        contentContainerStyle={{ paddingHorizontal: side, paddingVertical: 8 }}
      >
        {loop.map((way, i) => <Card key={`${way.key}-${i}`} way={way} i={i} x={x} copy={i < n || i >= 2 * n} />)}
      </Animated.ScrollView>
      <View className="flex-row items-center justify-center gap-item pt-stack" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {ways.map((way, i) => <View key={way.key} className={cn("h-[5px] w-[5px] rounded-full", i === index ? "bg-foreground" : "bg-foreground/30")} />)}
      </View>
    </View>
  );
}
