import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { Animated, type FlatList, Text, useWindowDimensions, View } from "react-native";
import { Pressable } from "@/components/fc/Press";

import { READABLE_WIDTH } from "@/lib/layout";
import { useReduceMotion } from "@/lib/motion";
import type { symbolProps } from "@/lib/symbols";
import { tone } from "@/lib/theme";
import { cn } from "@/lib/utils";

import { Icon, scrim } from "./parts";
import { Tilt } from "./Tilt";

export type Way = { key: string; title: string; sf: Parameters<typeof symbolProps>[0]; md: NonNullable<Parameters<typeof symbolProps>[1]>["android"]; photo?: string; /** One line about what the card opens, shown when it is held down. */ about?: string; open: () => void };

const edge = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const;
const CARD = 214;
const HEIGHT = 312;
const DWELL = 3800;
// How far a neighbour is drawn in toward the front card; less of it leaves the website's clear gap between them.
const GAP_PULL = 46;

/** One carousel card and its floor reflection. Built once: only the scroll position moves it. */
const Card = memo(function Card({ way, i, x, copy }: { way: Way; i: number; x: Animated.Value; /** The outer copies repeat the middle one and are not read out. */ copy: boolean }) {
  const move = useMemo(() => {
    const range = [(i - 1) * CARD, i * CARD, (i + 1) * CARD];
    // The website's stage: neighbours turn sharply inward, sit lower and tuck in beside the front card.
    return {
      scale: x.interpolate({ inputRange: range, outputRange: [0.84, 1, 0.84], extrapolate: "clamp" }),
      rotateY: x.interpolate({ inputRange: range, outputRange: ["70deg", "0deg", "-70deg"], extrapolate: "clamp" }),
      translateX: x.interpolate({ inputRange: range, outputRange: [-GAP_PULL, 0, GAP_PULL], extrapolate: "clamp" }),
      translateY: x.interpolate({ inputRange: range, outputRange: [10, 0, 10], extrapolate: "clamp" }),
      opacity: x.interpolate({ inputRange: range, outputRange: [0.92, 1, 0.92], extrapolate: "clamp" }),
    };
  }, [i, x]);
  const { scale, rotateY, translateX, translateY, opacity } = move;
  return (
            <Animated.View style={{ width: CARD, opacity, transform: [{ perspective: 900 }, { translateX }, { translateY }, { rotateY }, { scale }] }} accessibilityElementsHidden={copy} importantForAccessibility={copy ? "no-hide-descendants" : "auto"}>
              <Pressable accessibilityRole="button" accessibilityLabel={way.title} peek={{ title: way.title, lines: way.about ? [way.about] : undefined, photo: way.photo, action: "Open" }} onPress={way.open} className="active:opacity-80">
                <Tilt radius={28} max={9}>
                <View className="rounded-hero bg-card" style={{ height: HEIGHT, boxShadow: `7px 9px 18px -8px ${tone.redGlow}` }}>
                <View className="flex-1 overflow-hidden rounded-hero">
                  <Image cachePolicy="memory-disk" source={way.photo} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} contentFit="cover" transition={200} />
                  <LinearGradient colors={scrim} locations={[0.45, 0.75, 1]} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />
                  {/* The website's glass rim: a little red caught in the lower right corner, a frosted white band, its bright outer edge and a fine inner line. */}
                  <LinearGradient pointerEvents="none" colors={[tone.none, tone.none, tone.redWash]} locations={[0, 0.72, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={edge} />
                  <View pointerEvents="none" className="rounded-hero border-[7px] border-foreground/15" style={edge} />
                  <View pointerEvents="none" className="rounded-hero border-[1.5px] border-foreground/80" style={edge} />
                  <View pointerEvents="none" className="rounded-[21px] border border-foreground/30" style={{ position: "absolute", top: 7, left: 7, right: 7, bottom: 7 }} />
                  <View className="flex-1 items-center justify-end gap-inline p-inset">
                    <Icon sf={way.sf} md={way.md} size={26} />
                    <Text className="text-center font-head text-[20px] leading-[26px] text-foreground">{way.title}</Text>
                  </View>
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

// The cards repeat this many times, resting on the middle run: a finger can keep flinging either way without reaching an end.
const COPIES = 61;
const MID = Math.floor(COPIES / 2);

/** The website's Home carousel: one tall glass card in the middle, its neighbours turned away, sliding left on its own, round and round without an end. */
export function Carousel({ ways }: { ways: readonly Way[] }) {
  const { width } = useWindowDimensions();
  const reduceMotion = useReduceMotion();
  const side = (Math.min(width, READABLE_WIDTH) - CARD) / 2;
  const x = useRef(new Animated.Value(0)).current;
  const scroller = useRef<FlatList<Way>>(null);
  const n = ways.length;
  const span = n * CARD;
  const home = MID * span;
  const loop = useMemo(() => Array.from({ length: COPIES * n }, (_, i) => ways[i % n]), [ways, n]);
  const at = useRef(MID * n);
  const offset = useRef(home);
  const touching = useRef(false);
  const moving = useRef(false);
  const rest = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [index, setIndex] = useState(0);

  // Back onto the middle run by whole turns of the loop: the same cards land in the same places, so nothing is seen to move.
  const recenter = () => {
    const turns = Math.floor(offset.current / span) - MID;
    if (!turns) return;
    offset.current -= turns * span;
    at.current -= turns * n;
    scroller.current?.scrollToOffset({ offset: offset.current, animated: false });
  };
  useEffect(() => {
    at.current = MID * n;
    offset.current = home;
    scroller.current?.scrollToOffset({ offset: home, animated: false });
  }, [n, home]);
  useEffect(() => () => { if (rest.current) clearTimeout(rest.current); }, []);

  useEffect(() => {
    if (reduceMotion) return;
    const timer = setInterval(() => {
      if (touching.current || moving.current) return;
      recenter();
      scroller.current?.scrollToOffset({ offset: (at.current + 1) * CARD, animated: true });
    }, DWELL);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduceMotion, n]);

  return (
    <View accessibilityLabel="What's on FanCircle">
      <Animated.FlatList
        ref={scroller}
        data={loop}
        keyExtractor={(_, i) => String(i)}
        renderItem={({ item, index: i }) => <Card way={item} i={i} x={x} copy={Math.floor(i / n) !== MID} />}
        getItemLayout={(_, i) => ({ length: CARD, offset: CARD * i, index: i })}
        initialScrollIndex={MID * n}
        initialNumToRender={7}
        maxToRenderPerBatch={8}
        windowSize={9}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={CARD}
        decelerationRate="fast"
        scrollsToTop={false}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x } } }], {
          useNativeDriver: true,
          listener: (e: { nativeEvent: { contentOffset: { x: number } } }) => {
            const now = e.nativeEvent.contentOffset.x;
            offset.current = now;
            moving.current = true;
            // Once the row has come to rest, quietly return to the middle run so there is always the same long way to go on both sides.
            if (rest.current) clearTimeout(rest.current);
            rest.current = setTimeout(() => {
              moving.current = false;
              if (!touching.current) recenter();
            }, 160);
            // A very long run of flings: turn back before the last cards. A browser keeps its momentum through this; a phone gets here only after dozens of swipes without a pause.
            if (now < 2 * span || now > (COPIES - 3) * span) recenter();
            const i = Math.round(now / CARD);
            if (i === at.current) return;
            at.current = i;
            setIndex(((i % n) + n) % n);
          },
        })}
        onScrollBeginDrag={() => { touching.current = true; }}
        onScrollEndDrag={() => { touching.current = false; }}
        contentContainerStyle={{ paddingHorizontal: side, paddingVertical: 8 }}
      />
      <View className="flex-row items-center justify-center gap-item pt-stack" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {ways.map((way, i) => <View key={way.key} className={cn("h-[5px] w-[5px] rounded-full", i === index ? "bg-foreground" : "bg-foreground/30")} />)}
      </View>
    </View>
  );
}
