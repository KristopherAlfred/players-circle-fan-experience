import { Image } from "expo-image";
import { useIsFocused } from "expo-router";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { FlatList, Modal, Text, useWindowDimensions, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, G, Line, Path, Rect, Text as Words } from "react-native-svg";

import { Pressable } from "@/components/fc/Press";
import { impact } from "@/lib/haptics";
import { type LivePlay, type LiveState, type Marker, type Move, PLATE, SPORT, type Sport, type Spot } from "@/lib/livePlay";
import { type Game, loadLive } from "@/lib/scores";
import { pitch } from "@/lib/theme";

import { Dark } from "./Dark";
import { Icon } from "./parts";

const fill = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const;
/** Each surface's own size in its own units (yards or feet), length by width. */
const SIZE: Record<Sport, [number, number]> = { football: [120, 53.3], basketball: [94, 50], hockey: [200, 85], baseball: [100, 74], soccer: [105, 68] };
const NAME: Record<Sport, string> = { football: "field", basketball: "court", hockey: "rink", baseball: "diamond", soccer: "pitch" };
const REST: Record<Sport, Spot> = { football: { x: 0.5, y: 0.5 }, basketball: { x: 0.5, y: 0.5 }, hockey: { x: 0.5, y: 0.5 }, baseball: { x: 0.5, y: 0.7 }, soccer: { x: 0.5, y: 0.5 } };
/** How often the play-by-play is read again while a game is live. */
const EVERY = 10_000;
const hex = (color: string | undefined, fallback: string) => (color && /^[0-9a-f]{6}$/i.test(color) ? `#${color}` : fallback);

/** The plays of a live game, read again every ten seconds while its screen is in front. */
export function useLive(game: Game | null | undefined) {
  const focused = useIsFocused();
  const [state, setState] = useState<LiveState | null>(null);
  const live = game?.state === "in";
  const league = game?.league;
  const id = game?.eventId;
  useEffect(() => {
    if (!live || !focused || !league || !id) return;
    let on = true;
    const run = () =>
      loadLive(league, id)
        .then((s) => {
          if (on && s) setState(s);
        })
        .catch(() => {});
    run();
    const t = setInterval(run, EVERY);
    return () => {
      on = false;
      clearInterval(t);
    };
  }, [live, focused, league, id]);
  return live ? state : null;
}

function Football({ home, away, homeAbbr, awayAbbr, marker }: { home: string; away: string; homeAbbr: string; awayAbbr: string; marker: Marker | null }) {
  return (
    <>
      <Rect width={120} height={53.3} rx={2.4} fill={pitch.turf} />
      {[0, 2, 4, 6, 8].map((k) => <Rect key={k} x={10 + k * 10} width={10} height={53.3} fill={pitch.turfDark} opacity={0.45} />)}
      <Path d="M2.4 0H10V53.3H2.4A2.4 2.4 0 0 1 0 50.9V2.4A2.4 2.4 0 0 1 2.4 0Z" fill={home} />
      <Path d="M110 0H117.6A2.4 2.4 0 0 1 120 2.4V50.9A2.4 2.4 0 0 1 117.6 53.3H110Z" fill={away} />
      <Words x={5} y={26.65} fill={pitch.white} fontSize={6} fontWeight="800" textAnchor="middle" transform="rotate(-90 5 26.65)" dy={2}>{homeAbbr}</Words>
      <Words x={115} y={26.65} fill={pitch.white} fontSize={6} fontWeight="800" textAnchor="middle" transform="rotate(90 115 26.65)" dy={2}>{awayAbbr}</Words>
      {Array.from({ length: 11 }, (_, k) => <Line key={k} x1={10 + k * 10} x2={10 + k * 10} y1={0} y2={53.3} stroke={pitch.line} strokeWidth={0.45} />)}
      {[20, 30, 40, 50, 40, 30, 20].map((n, k) => (
        <Words key={k} x={30 + k * 10} y={47} fill={pitch.lineSoft} fontSize={4.6} fontWeight="700" textAnchor="middle">{String(n)}</Words>
      ))}
      {marker?.line != null ? <Line x1={marker.line * 120} x2={marker.line * 120} y1={1} y2={52.3} stroke={pitch.gain} strokeWidth={0.9} /> : null}
      {marker ? <Line x1={marker.ball * 120} x2={marker.ball * 120} y1={1} y2={52.3} stroke={pitch.scrimmage} strokeWidth={0.9} /> : null}
      <Path d="M1.2 22.6V30.7M118.8 22.6V30.7" stroke={pitch.post} strokeWidth={1.2} strokeLinecap="round" />
    </>
  );
}

function Basketball({ home, away }: { home: string; away: string }) {
  const half = (flip: boolean, color: string) => (
    <G transform={flip ? "translate(94 50) rotate(180)" : undefined}>
      <Rect x={0} y={17} width={19} height={16} fill={color} opacity={0.85} stroke={pitch.line} strokeWidth={0.4} />
      <Path d="M19 19A6 6 0 0 1 19 31" fill="none" stroke={pitch.line} strokeWidth={0.4} />
      <Path d="M0 3H14A23.75 23.75 0 0 1 14 47H0" fill="none" stroke={pitch.line} strokeWidth={0.4} />
      <Line x1={4} x2={4} y1={22} y2={28} stroke={pitch.white} strokeWidth={0.6} />
      <Circle cx={5.25} cy={25} r={0.95} fill="none" stroke={pitch.rimRed} strokeWidth={0.5} />
    </G>
  );
  return (
    <>
      <Rect width={94} height={50} rx={1.6} fill={pitch.wood} />
      {[0, 2, 4, 6, 8].map((k) => <Rect key={k} y={k * 5 + 2.5} width={94} height={2.5} fill={pitch.woodDark} opacity={0.22} />)}
      <Rect x={0.4} y={0.4} width={93.2} height={49.2} rx={1.4} fill="none" stroke={pitch.line} strokeWidth={0.5} />
      <Line x1={47} x2={47} y1={0} y2={50} stroke={pitch.line} strokeWidth={0.4} />
      <Circle cx={47} cy={25} r={6} fill="none" stroke={pitch.line} strokeWidth={0.4} />
      {half(false, away)}
      {half(true, home)}
    </>
  );
}

function Hockey() {
  return (
    <>
      <Rect width={200} height={85} rx={28} fill={pitch.ice} />
      <Line x1={100} x2={100} y1={0} y2={85} stroke={pitch.iceRed} strokeWidth={1.2} />
      <Line x1={75} x2={75} y1={0} y2={85} stroke={pitch.iceBlue} strokeWidth={1.2} />
      <Line x1={125} x2={125} y1={0} y2={85} stroke={pitch.iceBlue} strokeWidth={1.2} />
      <Line x1={11} x2={11} y1={4} y2={81} stroke={pitch.iceRed} strokeWidth={0.5} />
      <Line x1={189} x2={189} y1={4} y2={81} stroke={pitch.iceRed} strokeWidth={0.5} />
      <Circle cx={100} cy={42.5} r={15} fill="none" stroke={pitch.iceBlue} strokeWidth={0.6} />
      {[31, 169].flatMap((x) => [20.5, 64.5].map((y) => <Circle key={`${x}-${y}`} cx={x} cy={y} r={15} fill="none" stroke={pitch.iceRed} strokeWidth={0.5} />))}
      <Path d="M11 36.5A6 6 0 0 1 11 48.5Z" fill={pitch.iceBlue} opacity={0.35} />
      <Path d="M189 36.5A6 6 0 0 0 189 48.5Z" fill={pitch.iceBlue} opacity={0.35} />
      <Rect x={7.5} y={39.5} width={3.5} height={6} fill="none" stroke={pitch.iceRed} strokeWidth={0.6} />
      <Rect x={189} y={39.5} width={3.5} height={6} fill="none" stroke={pitch.iceRed} strokeWidth={0.6} />
      <Rect x={0.5} y={0.5} width={199} height={84} rx={27.5} fill="none" stroke={pitch.lineSoft} strokeWidth={1} />
    </>
  );
}

function Baseball() {
  // Drawn 100 by 74: home plate bottom centre, the fence across the top.
  return (
    <>
      <Rect width={100} height={74} rx={2.4} fill={pitch.turfDark} />
      <Path d="M50 66.6L4 33Q50 -12 96 33Z" fill={pitch.turf} />
      <Path d="M50 66.6L4 33M50 66.6L96 33" stroke={pitch.line} strokeWidth={0.4} />
      <Path d="M50 69L70.5 52.5L50 36L29.5 52.5Z" fill={pitch.dirt} />
      <Path d="M50 64L64 52.5L50 41L36 52.5Z" fill={pitch.turf} />
      <Circle cx={50} cy={52.5} r={2.2} fill={pitch.dirt} />
      {[[50, 66.6], [68, 52.5], [50, 38.5], [32, 52.5]].map(([x, y]) => <Rect key={`${x}-${y}`} x={x! - 1.1} y={y! - 1.1} width={2.2} height={2.2} fill={pitch.white} transform={`rotate(45 ${x} ${y})`} />)}
    </>
  );
}

function Soccer() {
  const box = (flip: boolean) => (
    <G transform={flip ? "translate(105 68) rotate(180)" : undefined}>
      <Rect x={0} y={13.85} width={16.5} height={40.3} fill="none" stroke={pitch.line} strokeWidth={0.4} />
      <Rect x={0} y={24.85} width={5.5} height={18.3} fill="none" stroke={pitch.line} strokeWidth={0.4} />
      <Path d="M16.5 26.7A9.15 9.15 0 0 1 16.5 41.3" fill="none" stroke={pitch.line} strokeWidth={0.4} />
      <Circle cx={11} cy={34} r={0.5} fill={pitch.line} />
      <Rect x={-0.2} y={30.3} width={1.6} height={7.4} fill={pitch.net} />
    </G>
  );
  return (
    <>
      <Rect width={105} height={68} rx={2} fill={pitch.turf} />
      {[0, 2, 4, 6].map((k) => <Rect key={k} x={k * 15} width={15} height={68} fill={pitch.turfDark} opacity={0.5} />)}
      <Rect x={0.4} y={0.4} width={104.2} height={67.2} rx={1.6} fill="none" stroke={pitch.line} strokeWidth={0.5} />
      <Line x1={52.5} x2={52.5} y1={0} y2={68} stroke={pitch.line} strokeWidth={0.4} />
      <Circle cx={52.5} cy={34} r={9.15} fill="none" stroke={pitch.line} strokeWidth={0.4} />
      {box(false)}
      {box(true)}
    </>
  );
}

/** The dashed line the last ball travelled, in the surface's own units. */
function Trail({ move, sport }: { move: Move; sport: Sport }) {
  const [w, h] = SIZE[sport];
  const from = move.from;
  if (!from) return null;
  const bow = move.lift * h * 0.28;
  const mx = ((from.x + move.to.x) / 2) * w;
  const my = ((from.y + move.to.y) / 2) * h - bow;
  return (
    <>
      <Path d={`M${from.x * w} ${from.y * h}Q${mx} ${my} ${move.to.x * w} ${move.to.y * h}`} fill="none" stroke={pitch.trail} strokeWidth={w / 190} strokeDasharray={`${w / 80} ${w / 80}`} strokeLinecap="round" opacity={0.75} />
      {move.then ? <Line x1={move.to.x * w} y1={move.to.y * h} x2={move.then.x * w} y2={move.then.y * h} stroke={pitch.trail} strokeWidth={w / 190} opacity={0.5} /> : null}
    </>
  );
}

const BALL: Record<Sport, { size: number; color: string; edge: string; wide?: boolean }> = {
  football: { size: 0.062, color: pitch.football, edge: pitch.white, wide: true },
  basketball: { size: 0.07, color: pitch.basketball, edge: pitch.puck },
  hockey: { size: 0.05, color: pitch.puck, edge: pitch.white },
  baseball: { size: 0.05, color: pitch.white, edge: pitch.iceRed },
  soccer: { size: 0.055, color: pitch.white, edge: pitch.puck },
};

/** The ball, thrown along the newest play's path whenever a new play arrives. */
function Ball({ sport, play, rest, width, height, tilted }: { sport: Sport; play: LivePlay | null; rest: Spot; width: number; height: number; tilted: boolean }) {
  const still = useReducedMotion();
  const fx = useSharedValue(rest.x), fy = useSharedValue(rest.y), tx = useSharedValue(rest.x), ty = useSharedValue(rest.y), hx = useSharedValue(rest.x), hy = useSharedValue(rest.y);
  const a = useSharedValue(1), b = useSharedValue(1), lift = useSharedValue(0), show = useSharedValue(1);
  const lies = useRef(rest);
  const thrown = useRef<string | null>(null);
  const id = play?.id ?? null;
  useEffect(() => {
    const move = play?.move;
    if (!id || thrown.current === id) return;
    const first = thrown.current === null;
    thrown.current = id;
    if (!move) return;
    const from = move.from ?? lies.current;
    const end = move.then ?? move.to;
    fx.value = from.x; fy.value = from.y; tx.value = move.to.x; ty.value = move.to.y; hx.value = end.x; hy.value = end.y;
    lift.value = move.lift;
    show.value = 1;
    const reach = Math.hypot(move.to.x - from.x, (move.to.y - from.y) * 0.5);
    const fly = still ? 0 : Math.round(520 + 900 * Math.max(move.lift * 0.8, reach));
    const carry = move.then && !still ? 700 : 0;
    const wait = still ? 0 : 350;
    a.value = 0; b.value = 0;
    a.value = withDelay(wait, withTiming(1, { duration: fly, easing: move.lift > 0 ? Easing.inOut(Easing.quad) : Easing.out(Easing.cubic) }));
    b.value = withDelay(wait + fly, withTiming(1, { duration: carry, easing: Easing.out(Easing.quad) }));
    lies.current = move.gone ? rest : end;
    const knock = first ? null : setTimeout(impact, wait + fly);
    let back: ReturnType<typeof setTimeout> | null = null;
    if (move.gone) {
      show.value = withDelay(wait + fly + carry + 500, withTiming(0, { duration: 400 }));
      back = setTimeout(() => {
        fx.value = tx.value = hx.value = rest.x; fy.value = ty.value = hy.value = rest.y;
        lift.value = 0;
        show.value = withTiming(1, { duration: 300 });
      }, wait + fly + carry + 950);
    }
    return () => {
      if (knock) clearTimeout(knock);
      if (back) clearTimeout(back);
    };
    // The spot the ball rests on is read when the play arrives; a later change of it must not replay the throw.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  const kind = BALL[sport];
  const size = Math.max(9, height * kind.size * 2.2);
  // Where the ball is on the surface, and how high in its flight (0 on the ground).
  const at = useDerivedValue(() => {
    const x = (fx.value + (tx.value - fx.value) * a.value) * (1 - b.value) + hx.value * b.value;
    const y = (fy.value + (ty.value - fy.value) * a.value) * (1 - b.value) + hy.value * b.value;
    return { x: x * width - size / 2, y: y * height - size / 2, air: Math.sin(Math.PI * a.value) * lift.value };
  });
  const ball = useAnimatedStyle(() => {
    const s = at.value;
    return { opacity: show.value, transform: [{ translateX: s.x }, { translateY: s.y - (tilted ? s.air * height * 0.55 : 0) }, { scale: 1 + s.air * (tilted ? 0.5 : 0.95) }] };
  });
  const shade = useAnimatedStyle(() => {
    const s = at.value;
    return { opacity: show.value * (0.5 - s.air * 0.25), transform: [{ translateX: s.x + s.air * 3 }, { translateY: s.y + 2 + s.air * 4 }, { scaleX: 1 + s.air * 0.4 }] };
  });
  return (
    <>
      <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, top: 0, width: size, height: size * 0.7, borderRadius: size, backgroundColor: pitch.shadow }, shade]} />
      <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, top: 0, width: size, height: size, alignItems: "center", justifyContent: "center" }, ball]}>
        <View style={{ width: kind.wide ? size * 1.25 : size, height: kind.wide ? size * 0.78 : size, borderRadius: size, backgroundColor: kind.color, borderWidth: 1, borderColor: kind.edge }} />
      </Animated.View>
    </>
  );
}

/** One playing surface with its ball, drawn `width` wide and lying flat; the caller tilts or turns it. */
const Surface = memo(function Surface({ game, state, width, tilted }: { game: Game; state: LiveState | null; width: number; tilted: boolean }) {
  const sport = SPORT[game.league];
  const [w, h] = SIZE[sport];
  const height = (width * h) / w;
  const last = state?.plays[state.plays.length - 1] ?? null;
  // The newest play that moved the ball: a timeout or a substitution keeps the last throw on the field.
  const moved = useMemo(() => [...(state?.plays ?? [])].reverse().find((p) => p.move) ?? null, [state]);
  const home = hex(game.home.color, pitch.fallbackHome);
  const away = hex(game.away.color, pitch.fallbackAway);
  const rest = sport === "football" && state?.marker ? { x: state.marker.ball, y: 0.5 } : sport === "baseball" ? PLATE : REST[sport];
  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height} viewBox={`0 0 ${w} ${h}`}>
        {sport === "football" ? <Football home={home} away={away} homeAbbr={game.home.abbr} awayAbbr={game.away.abbr} marker={state?.marker ?? null} /> : sport === "basketball" ? <Basketball home={home} away={away} /> : sport === "hockey" ? <Hockey /> : sport === "baseball" ? <Baseball /> : <Soccer />}
        {moved?.move && moved === last ? <Trail move={moved.move} sport={sport} /> : null}
      </Svg>
      <Ball sport={sport} play={moved} rest={rest} width={width} height={height} tilted={tilted} />
    </View>
  );
});

function LastPlay({ game, play }: { game: Game; play: LivePlay | null }) {
  const side = play?.side ? game[play.side] : null;
  return (
    <View className="min-h-[58px] flex-row items-center gap-item rounded-[16px] border border-edge-15 bg-pane-5 px-item py-stack">
      {side?.logo ? <Image cachePolicy="memory-disk" source={side.logo} style={{ width: 30, height: 30 }} contentFit="contain" /> : <View className="h-[30px] w-[30px] rounded-full bg-pane-10" />}
      <View className="flex-1">
        <View className="flex-row items-center gap-[6px]">
          <Text className="shrink font-bodys text-[13px] leading-[17px] text-foreground" numberOfLines={1}>{play?.title ?? "Waiting for the next play"}</Text>
          {play ? <Text className="font-bodym text-[9px] uppercase text-foreground/50" style={{ letterSpacing: 1 }}>Last play</Text> : null}
        </View>
        {play?.text ? <Text className="font-body text-[11px] leading-[15px] text-foreground/70" numberOfLines={2}>{play.text}</Text> : null}
      </View>
    </View>
  );
}

function Score({ game, marker }: { game: Game; marker: Marker | null }) {
  const side = (which: "away" | "home") => (
    <View className={`flex-1 flex-row items-center gap-stack ${which === "home" ? "justify-end" : ""}`}>
      {which === "home" ? <Text className="font-headb text-[24px] leading-[28px] text-foreground">{game.home.score}</Text> : null}
      <Image cachePolicy="memory-disk" source={game[which].logo} style={{ width: 30, height: 30 }} contentFit="contain" accessibilityLabel={game[which].name} />
      {which === "away" ? <Text className="font-headb text-[24px] leading-[28px] text-foreground">{game.away.score}</Text> : null}
    </View>
  );
  return (
    <View className="flex-row items-center gap-stack">
      {side("away")}
      <View className="items-center">
        <View className="flex-row items-center gap-[5px]">
          <View className="h-[6px] w-[6px] rounded-full bg-primary" />
          <Text className="font-bodys text-[9px] uppercase text-primary" style={{ letterSpacing: 1.4 }}>Live · {game.league}</Text>
        </View>
        <Text className="font-bodys text-[12px] leading-[16px] text-foreground">{game.detail}</Text>
        {marker?.text ? <Text className="font-body text-[10px] leading-[14px] text-foreground/60">{marker.text}</Text> : null}
      </View>
      {side("home")}
    </View>
  );
}

/** The top-down view a tap opens: the surface turned upright and enlarged, with the latest plays under it. */
function Above({ game, state, onClose }: { game: Game; state: LiveState | null; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const screen = useWindowDimensions();
  const still = useReducedMotion();
  const sport = SPORT[game.league];
  const [w, h] = SIZE[sport];
  // The diamond already reads upright; every other surface is turned so its length runs down the screen.
  const upright = sport !== "baseball";
  const room = Math.min(screen.width, 520) - 32;
  const long = upright ? Math.min(screen.height * 0.52, (room * w) / h) : room;
  const across = (long * h) / w;
  const rise = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    rise.value = withTiming(1, { duration: still ? 0 : 620, easing: Easing.out(Easing.cubic) });
  }, [rise, still]);
  // Starts as the tilted card's field and rises to straight above it.
  const lens = useAnimatedStyle(() => ({ opacity: 0.4 + rise.value * 0.6, transform: [{ perspective: 700 }, { rotateX: `${(1 - rise.value) * 55}deg` }, { scale: 0.6 + rise.value * 0.4 }] }));
  const plays = useMemo(() => [...(state?.plays ?? [])].reverse().slice(0, 14), [state]);
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Dark className="flex-1 bg-background" style={{ paddingTop: insets.top + 8 }}>
        <View className="flex-row items-center gap-item px-inset">
          <View className="flex-1"><Score game={game} marker={state?.marker ?? null} /></View>
          <Pressable peek={false} accessibilityRole="button" accessibilityLabel="Close the top-down view" onPress={onClose} className="h-[44px] w-[44px] items-center justify-center rounded-full border border-edge-25 bg-pane-10 active:opacity-70">
            <Icon sf="xmark" md="close" size={15} />
          </Pressable>
        </View>
        <FlatList
          data={plays}
          keyExtractor={(p) => p.id}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 24, gap: 8 }}
          ListHeaderComponent={
            <View className="items-center gap-stack py-item">
              <Animated.View style={[{ width: upright ? across : long, height: upright ? long : across, alignItems: "center", justifyContent: "center" }, lens]}>
                <View style={upright ? { width: long, height: across, transform: [{ rotate: "90deg" }] } : undefined}>
                  <Surface game={game} state={state} width={long} tilted={false} />
                </View>
              </Animated.View>
              <Text className="text-center font-body text-[10px] leading-[14px] text-foreground/55">Drawn from the live play-by-play feed, a few seconds behind the broadcast.</Text>
            </View>
          }
          ListEmptyComponent={<Text className="py-item text-center font-body text-[12px] text-foreground/60">Plays appear here as the feed reports them.</Text>}
          renderItem={({ item }) => {
            const side = item.side ? game[item.side] : null;
            return (
              <View className="flex-row items-start gap-item rounded-[14px] border border-edge-15 bg-pane-5 px-item py-stack">
                {side?.logo ? <Image cachePolicy="memory-disk" source={side.logo} style={{ width: 22, height: 22 }} contentFit="contain" /> : <View className="h-[22px] w-[22px]" />}
                <View className="flex-1">
                  <Text className={`font-bodys text-[12px] leading-[16px] ${item.score ? "text-primary" : "text-foreground"}`}>{item.title}</Text>
                  <Text className="font-body text-[11px] leading-[15px] text-foreground/70">{item.text}</Text>
                </View>
              </View>
            );
          }}
        />
      </Dark>
    </Modal>
  );
}

/**
 * A live game as a small tilted field, court, rink, diamond or pitch: the ball follows each play the feed reports,
 * and a tap rises to the view from above. Draws nothing unless the game is live.
 */
export function LiveGameCard({ game: listed, score = true }: { game: Game; /** Off where the page already shows the score. */ score?: boolean }) {
  const state = useLive(listed);
  const [width, setWidth] = useState(0);
  const [open, setOpen] = useState(false);
  // The play-by-play read carries a fresher score and clock than the list the card came from.
  const game = useMemo<Game>(() => (state?.board ? { ...listed, detail: state.board.detail || listed.detail, home: { ...listed.home, score: state.board.home }, away: { ...listed.away, score: state.board.away } } : listed), [listed, state?.board]);
  if (listed.state !== "in") return null;
  const sport = SPORT[game.league];
  const [w, h] = SIZE[sport];
  const last = state?.plays[state.plays.length - 1] ?? null;
  const inner = Math.max(0, width - 28);
  const tall = (inner * h) / w;
  return (
    <Dark className="overflow-hidden rounded-[24px] border border-edge-15 bg-card">
      <Pressable peek={false} accessibilityRole="button" accessibilityLabel={`${game.away.name} at ${game.home.name}, live ${NAME[sport]}. ${last?.text ?? ""} Open the view from above`} onPress={() => setOpen(true)} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} className="gap-stack p-[14px] active:opacity-90">
        {score ? <Score game={game} marker={state?.marker ?? null} /> : state?.marker?.text ? <Text className="text-center font-bodys text-[11px] text-foreground/75">{state.marker.text}</Text> : null}
        {/* Laid back as a table top: the far side narrows. The frame keeps only the height the tilted surface shows. */}
        <View style={{ height: tall * 0.74, alignItems: "center", justifyContent: "center" }}>
          {inner > 0 ? (
            <View style={{ transform: [{ perspective: 620 }, { rotateX: "50deg" }, { scale: 0.94 }] }}>
              <Surface game={game} state={state} width={inner} tilted />
            </View>
          ) : null}
        </View>
        <LastPlay game={game} play={last} />
      </Pressable>
      {open ? <Above game={game} state={state} onClose={() => setOpen(false)} /> : null}
    </Dark>
  );
}
