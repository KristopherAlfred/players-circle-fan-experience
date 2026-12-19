import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useIsFocused } from "expo-router";
import type { LucideIcon } from "lucide-react-native";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, { cancelAnimation, Easing, type SharedValue, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { Pressable } from "@/components/fc/Press";
import { AT, carouselOffset, carouselSnap, DWELL, GLIDE_MS, mix, SPRING, STAGE, STEP } from "@/lib/carousel";
import { useReduceMotion } from "@/lib/motion";
import { toOf } from "@/lib/peek";
import { useStageGlass } from "@/lib/theme";

import { Tilt } from "./Tilt";

export type Way = {
  key: string;
  title: string;
  /** The title on two lines, for the narrow side panels. */
  lines: [string, string];
  Icon: LucideIcon;
  photo?: string;
  /** Which part of the photo stays in view, as the website crops it. */
  focus: { left: `${number}%`; top: `${number}%` };
  /** One line about what the card opens, shown when it is held down. */
  about?: string;
  open: () => void;
};

const fill = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const;
const glide = { duration: GLIDE_MS, easing: Easing.bezier(0.45, 0, 0.25, 1) } as const;
const clamp01 = (v: number) => {
  "worklet";
  return Math.min(1, Math.max(0, v));
};

/** The pane of glass and the photo behind it, as the website draws them. Shared by a panel and its floor reflection. */
const Face = memo(function Face({ way, front, plain }: { way: Way; front: boolean; /** The reflection: photo and rim only. */ plain?: boolean }) {
  const g = useStageGlass();
  const r = front ? 25 : 19;
  const rim = g.rimW[front ? 0 : 1];
  // The inner line always sits inside the rim, however thick the look draws it.
  const inset = Math.max(front ? 6 : 5, rim + 4);
  const over = { position: "absolute", top: -rim, left: -rim, right: -rim, bottom: -rim } as const;
  return (
    <View style={[fill, { borderRadius: r, backgroundColor: g.night }, plain ? null : { boxShadow: front ? g.shadow : g.shadowSide }]}>
      {/* The rim is clear glass, so the photograph colours it: the picture runs to the very edge under it, as on the website. */}
      {plain ? null : (
        <View style={[fill, { borderRadius: r, overflow: "hidden" }]}>
          <Image cachePolicy="memory-disk" source={way.photo} style={fill} contentFit="cover" contentPosition={way.focus} />
          <LinearGradient colors={g.dusk} locations={g.duskAt} style={fill} />
        </View>
      )}
      {/* Outer rim: white at the upper left, a little red at the lower right. */}
      <LinearGradient colors={front ? g.rim : g.rimSoft} locations={front ? g.rimAt : g.rimSoftAt} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[fill, { borderRadius: r }]} />
      <View style={{ position: "absolute", top: rim, left: rim, right: rim, bottom: rim, borderRadius: r - rim, overflow: "hidden", backgroundColor: g.night }}>
        {/* Laid out on the whole face, so it lines up with the copy under the rim. */}
        <Image cachePolicy="memory-disk" source={way.photo} style={over} contentFit="cover" contentPosition={way.focus} blurRadius={plain ? 3 : 0} />
        {/* Darkening toward the caption only; the photograph itself stays clear. */}
        <LinearGradient colors={plain ? g.duskFloor : g.dusk} locations={plain ? [0, 0.4, 1] : g.duskAt} style={over} />
      </View>
      {plain ? null : (
        // The glass lies over the rim, edge to edge, as on the website: its highlights sit on the border, not inside it.
        <View pointerEvents="none" style={[fill, { borderRadius: r, overflow: "hidden" }]}>
          <LinearGradient colors={g.sheen} locations={g.sheenAt} start={{ x: 0, y: 0.25 }} end={{ x: 1, y: 0.75 }} style={fill} />
          <LinearGradient colors={g.redCorner} locations={[0, 0.7, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={fill} />
          <LinearGradient colors={g.blueCorner} locations={[0, 0.3, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={fill} />
          {/* White specular glints on the lit edges. */}
          <LinearGradient colors={g.glint(0.7)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: "absolute", top: 0.5, left: "0%", width: "60%", height: 1.8 }} />
          <LinearGradient colors={g.glint(0.58)} style={{ position: "absolute", left: 0.5, top: "2%", height: "40%", width: 1.8 }} />
          <LinearGradient colors={g.glint(0.36)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: "absolute", bottom: 0.5, left: "52%", width: "44%", height: 1.5 }} />
          <LinearGradient colors={g.glint(0.3)} style={{ position: "absolute", right: 0.5, top: "66%", height: "28%", width: 1.5 }} />
          <View style={[fill, { borderRadius: r, boxShadow: g.bevel }]} />
          {/* The inner edge that gives the pane its thickness. */}
          <View style={{ position: "absolute", top: inset, left: inset, right: inset, bottom: inset, borderRadius: (front ? 25 : 19) - inset, borderWidth: 1, borderColor: g.inner, borderBottomColor: g.innerDim, borderRightColor: g.innerDim }} />
        </View>
      )}
    </View>
  );
});

/** One glass panel: it stands, turns and resizes by its distance from the centre, exactly as on the website. */
const Panel = memo(function Panel({ way, index, count, position, front, hidden, onOpen, onShow }: { way: Way; index: number; count: number; position: SharedValue<number>; front: boolean; hidden: boolean; onOpen: () => void; onShow: () => void }) {
  const g = useStageGlass();
  const depth = g.slab;
  const [side, drop] = g.slabFront;
  const d = useDerivedValue(() => carouselOffset(index, position.value, count));
  // The pane's side wall: it shows on the edge a turned card faces the middle with, and as a lip under the front card.
  const wall = useAnimatedStyle(() => {
    const turn = Math.max(-1, Math.min(1, d.value));
    const facing = 1 - Math.abs(turn);
    return { transform: [{ translateX: -turn * depth }, { translateY: -2 + facing * (drop + 2) }, { scaleX: 1 + (facing * side * 2) / mix(d.value, AT.width) }] };
  });
  const slot = useAnimatedStyle(() => ({
    zIndex: Math.round(30 - Math.abs(d.value) * 10),
    opacity: clamp01(2.4 - Math.abs(d.value) * 1.4),
    transform: [{ perspective: STAGE.perspective }, { translateX: mix(d.value, AT.x) }, { translateY: mix(d.value, AT.y) }, { rotateY: `${mix(d.value, AT.rotateY)}deg` }],
  }));
  const size = useAnimatedStyle(() => ({ width: mix(d.value, AT.width), height: mix(d.value, AT.height) }));
  // The front and side captions are separate fixed-size layers that hand over to each other midway, so the words are never gone (owner request; the website leaves a short gap); each shrinks with its panel.
  const big = useAnimatedStyle(() => ({ opacity: clamp01(3 - Math.abs(d.value) * 5), transform: [{ scale: mix(d.value, AT.width) / 212 }] }));
  const small = useAnimatedStyle(() => ({ opacity: clamp01(Math.abs(d.value) * 5 - 2), transform: [{ scale: mix(d.value, AT.width) / 128 }] }));
  const Mark = way.Icon;
  return (
    <Animated.View pointerEvents="box-none" style={[{ position: "absolute", top: 0, left: 0, right: 0, height: STAGE.height, alignItems: "center", transformOrigin: `50% ${STAGE.originY}` }, slot]}>
      <Animated.View style={size} pointerEvents={hidden ? "none" : "auto"} accessibilityElementsHidden={hidden} importantForAccessibility={hidden ? "no-hide-descendants" : "auto"}>
        {/* The panel's own mirror image on the floor: squashed, softened and fading into the black. */}
        <View pointerEvents="none" style={[fill, { transformOrigin: "50% 100%", transform: [{ translateY: 4 }, { scaleY: -0.36 }], opacity: g.floorShow[front ? 0 : 1] }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Face way={way} front={front} plain />
          <LinearGradient colors={g.floorFade} locations={g.floorFadeAt} style={[fill, { borderRadius: front ? 25 : 19 }]} />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={front ? `Open ${way.title}` : `Show ${way.title}`}
          peek={front ? (toOf(way.open) ?? false) : false}
          onPress={front ? onOpen : onShow}
          style={fill}
        >
          <Tilt radius={front ? 25 : 19} max={8} lift={8} rim={false} stretch style={fill}>
            {depth ? (
              <Animated.View pointerEvents="none" style={[fill, { borderRadius: front ? 25 : 19, overflow: "hidden", borderWidth: 0.5, borderColor: g.slabEdge }, wall]}>
                <LinearGradient colors={g.slabFill} locations={[0, 0.5, 1]} style={fill} />
              </Animated.View>
            ) : null}
            <Face way={way} front={front} />
            <Animated.View pointerEvents="none" style={[{ position: "absolute", bottom: 0, left: "50%", marginLeft: -100, width: 200, paddingHorizontal: 16, paddingBottom: 17, alignItems: "center", transformOrigin: "50% 100%" }, big]}>
              <View style={{ marginBottom: 4, transform: [{ rotate: "-18deg" }] }}>
                <Mark size={30} strokeWidth={1.7} color="#fff" />
              </View>
              <Text numberOfLines={1} className="text-center font-head text-[20px] leading-[23px] text-white" style={{ letterSpacing: -0.5, textShadowColor: g.textShadow, textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 10 }}>{way.title}</Text>
            </Animated.View>
            <Animated.View pointerEvents="none" style={[{ position: "absolute", bottom: 0, left: "50%", marginLeft: -56, width: 112, paddingHorizontal: 8, paddingBottom: 25, alignItems: "center", transformOrigin: "50% 100%" }, small]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <View style={{ marginBottom: 4 }}>
                <Mark size={24} strokeWidth={1.7} color="#fff" />
              </View>
              <Text className="text-center font-head text-[12.5px] leading-[15px] text-white" style={{ letterSpacing: -0.125, textShadowColor: g.textShadow, textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 10 }}>{way.lines[0]}{"\n"}{way.lines[1]}</Text>
            </Animated.View>
          </Tilt>
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
});

/**
 * The website's Home carousel, value for value: one glass panel in front, its neighbours turned away at the sides,
 * every panel placed by one position that keeps counting, so the loop never ends. It follows the finger, carries a
 * flick's speed, lands on a card, and slides left on its own, resting on each card.
 */
export function Carousel({ ways }: { ways: readonly Way[] }) {
  const g = useStageGlass();
  const count = ways.length;
  const still = useReduceMotion();
  const focused = useIsFocused();
  const position = useSharedValue(0);
  const from = useSharedValue(0);
  const [active, setActive] = useState(0);
  const auto = useRef({ on: true, last: 0, held: false, draggedAt: 0 });

  useAnimatedReaction(
    () => ((Math.round(position.value) % count) + count) % count,
    (now, before) => {
      if (now !== before) scheduleOnRN(setActive, now);
    },
  );

  // Slides left on its own and rests on each card. Swiping only postpones the next slide; choosing a card stops it.
  useEffect(() => {
    if (still || !focused) return;
    auto.current.last = Date.now();
    const timer = setInterval(() => {
      const a = auto.current;
      if (!a.on || a.held || Date.now() - a.last < DWELL) return;
      a.last = Date.now() + GLIDE_MS;
      position.value = withTiming(Math.round(position.value) + 1, glide);
    }, 250);
    return () => clearInterval(timer);
  }, [position, still, focused]);

  const hold = useCallback((held: boolean) => {
    const a = auto.current;
    a.held = held;
    a.last = Date.now();
    if (!held) a.draggedAt = Date.now();
  }, []);
  const show = useCallback(
    (index: number) => {
      const a = auto.current;
      // A browser sends a click after a drag ends; that is not a choice.
      if (Date.now() - a.draggedAt < 400) return;
      a.on = false;
      const target = position.value + carouselOffset(index, position.value, count);
      position.value = still ? target : withSpring(target, SPRING);
    },
    [position, count, still],
  );

  const pan = usePanGesture({
    activeOffsetX: [-8, 8],
    failOffsetY: [-12, 12],
    onActivate: () => {
      cancelAnimation(position);
      from.value = position.value;
      scheduleOnRN(hold, true);
    },
    onUpdate: (e) => {
      position.value = from.value - e.translationX / STEP;
    },
    onDeactivate: (e) => {
      // The flick's speed in cards per second, as the website measures it.
      const v = Math.max(-6, Math.min(6, -e.velocityX / STEP));
      const target = carouselSnap(from.value, position.value, v);
      position.value = still ? target : withSpring(target, { ...SPRING, velocity: v });
      // Only a real drag counts: a plain tap never activates, so it stays a tap.
      scheduleOnRN(hold, false);
    },
  });

  return (
    <View accessibilityLabel="What's on FanCircle" style={{ marginTop: 14, paddingBottom: 2 }}>
      <GestureDetector gesture={pan} touchAction="pan-y">
        <View style={{ height: STAGE.height }}>
          {/* The floor: a faint horizon line where the panels stand. */}
          <LinearGradient pointerEvents="none" colors={g.floorLine} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: "absolute", top: 313, left: "6%", right: "6%", height: 1.5 }} />
          {ways.map((way, index) => (
            <Panel
              key={way.key}
              way={way}
              index={index}
              count={count}
              position={position}
              front={index === active}
              hidden={Math.abs(carouselOffset(index, active, count)) > 1.5}
              onOpen={() => {
                if (Date.now() - auto.current.draggedAt >= 400) way.open();
              }}
              onShow={() => show(index)}
            />
          ))}
        </View>
      </GestureDetector>
      <View className="flex-row items-center justify-center" style={{ marginTop: 22, gap: 10, zIndex: 40 }}>
        {ways.map((way, index) => (
          <Pressable key={way.key} accessibilityRole="button" accessibilityLabel={`Show ${way.title}`} accessibilityState={{ selected: index === active }} peek={false} hitSlop={{ top: 19, bottom: 19, left: 5, right: 5 }} onPress={() => show(index)}>
            <View style={[{ width: 6, height: 6, borderRadius: 3, backgroundColor: g.dot }, index === active ? { backgroundColor: g.dotOn, transform: [{ scale: 1.15 }], boxShadow: g.dotGlow } : null]} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}
