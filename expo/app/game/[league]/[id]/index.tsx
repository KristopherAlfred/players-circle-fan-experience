import { useParams } from "@/lib/params";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from "react-native";
import { Pressable } from "@/components/fc/Press";
import { go } from "@/lib/go";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ClipPlayer } from "@/components/fc/FeedVideo";
import { GameCta, GameHeading, GameNotice, GameSkeleton, useGame } from "@/components/fc/GameParts";
import { LiveGameCard } from "@/components/fc/LiveField";
import { Tilt } from "@/components/fc/Tilt";
import { Icon, Screen, useBarHeight } from "@/components/fc/parts";
import { teamByName } from "@/lib/content";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { awayWinChance, type Game, type Highlight, playoffRound, type Side } from "@/lib/scores";
import { useSession } from "@/lib/session";
import { space, tone, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

const fill = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const;
const SIDES = ["away", "home"] as const;
type Which = (typeof SIDES)[number];

function Board({ game, homeWin }: { game: Game; homeWin: number | null }) {
  const live = game.state === "in";
  const away = homeWin == null ? null : awayWinChance(homeWin);
  return (
    <View className="items-center overflow-hidden rounded-[26px] border border-edge-15 px-[14px] py-[18px]">
      <LinearGradient colors={[tone.shine, tone.none]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={fill} />
      <Text className="text-center font-bodys text-[9px] uppercase text-primary" style={{ letterSpacing: 1.6 }}>
        {game.league} · {live ? "LIVE " : ""}{game.detail}
      </Text>
      {game.note ? (
        <Text className={cn("pt-[6px] text-center text-[11px] leading-[15px]", playoffRound(game.note) ? "font-bodys" : "font-body text-foreground/70")} style={playoffRound(game.note) ? { color: tone.gold } : undefined}>
          {game.note}
        </Text>
      ) : null}
      <View className="flex-row gap-[10px] self-stretch pb-[6px] pt-[10px]">
        {SIDES.map((k, i) => {
          const s: Side = game[k];
          return (
            <View key={k} accessible accessibilityLabel={`${s.rank ? `Number ${s.rank} ` : ""}${s.name}${game.state === "pre" ? "" : `, ${s.score}`}`} className="flex-1 items-center gap-[2px]">
              <Image cachePolicy="memory-disk" source={s.logo} style={{ width: 52, height: 52 }} contentFit="contain" />
              <Text className="font-headb text-[15px] leading-[20px] text-foreground">
                {s.rank ? <Text className="font-bodys text-[10px] text-foreground/60">#{s.rank} </Text> : null}
                {s.abbr}
              </Text>
              <Text className="text-center font-body text-[9px] leading-[12px] text-foreground/70" numberOfLines={1}>{s.name}</Text>
              {game.state !== "pre" ? <Text className="font-headb text-[30px] leading-[38px] text-foreground" style={{ fontVariant: ["tabular-nums"] }}>{s.score}</Text> : null}
              {i === 0 ? <Text className="absolute right-[-14px] top-[22px] font-bodys text-[10px] text-foreground/50">VS</Text> : null}
            </View>
          );
        })}
      </View>
      {away != null && homeWin != null && game.state !== "post" ? (
        <View accessible accessibilityLabel={`Win probability. ${game.away.abbr} ${away} percent, ${game.home.abbr} ${homeWin} percent`} className="self-stretch pt-item">
          <View className="flex-row items-center justify-between pb-[6px]">
            <Text className="font-bodys text-[11px] text-foreground">{game.away.abbr} {away}%</Text>
            <Text className="font-bodym text-[9px] uppercase text-foreground/60" style={{ letterSpacing: 0.7 }}>Win probability</Text>
            <Text className="font-bodys text-[11px] text-foreground">{homeWin}% {game.home.abbr}</Text>
          </View>
          <View className="h-[6px] overflow-hidden rounded-full bg-foreground/20">
            <LinearGradient colors={[tone.redBar, tone.redBarDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 6, borderRadius: 3, width: `${away}%` }} />
          </View>
        </View>
      ) : null}
      <Text className="pt-item font-body text-[10px] text-foreground/60">Updates every 30 secs</Text>
    </View>
  );
}

function Clip({ clip, onPress }: { clip: Highlight; onPress: () => void }) {
  return (
    <Tilt radius={18} max={6}>
      <Pressable dark accessibilityRole="button" accessibilityLabel={`Play highlight. ${clip.title}`} onPress={onPress} className="overflow-hidden rounded-[18px] border border-edge-15 bg-card active:opacity-80" style={{ width: 200, aspectRatio: 16 / 10 }}>
        <Image cachePolicy="memory-disk" source={clip.thumb} style={fill} contentFit="cover" transition={150} />
        <LinearGradient colors={[tone.clear, tone.veil]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 62 }} />
        <View pointerEvents="none" className="absolute right-stack top-stack">
          <Icon sf="play.circle" md="play_circle" size={22} />
        </View>
        <Text className="absolute bottom-stack left-[10px] right-[10px] font-bodys text-[10px] leading-[13px] text-foreground" numberOfLines={2}>{clip.title}</Text>
      </Pressable>
    </Tilt>
  );
}

/** Local-only rivalry chat and tap battle for one game: nothing leaves this phone. */
function Battle({ game }: { game: Game }) {
  const c = useThemeColors();
  const [mine, setMine] = useState<Which | null>(null);
  const [chat, setChat] = useState<{ id: number; side: Which; text: string }[]>([]);
  const [draft, setDraft] = useState("");
  const [taps, setTaps] = useState({ away: 0, home: 0 });
  const total = taps.away + taps.home || 1;
  const ready = !!mine && !!draft.trim();
  const send = () => {
    if (!mine || !draft.trim()) return;
    setChat((list) => [...list, { id: Date.now(), side: mine, text: draft.trim().slice(0, 200) }]);
    setDraft("");
  };
  return (
    <View className="gap-[10px] rounded-[24px] border border-edge-15 bg-card/70 p-[14px]">
      <Text className="font-body text-[10px] leading-[14px] text-foreground/70">Pick your side, then trash-talk and tap to power up your circle. Preview only — messages and taps stay on this device for this visit.</Text>
      <View className="flex-row gap-stack">
        {SIDES.map((k) => (
          <Pressable dark={mine === k} key={k} accessibilityRole="button" accessibilityState={{ selected: mine === k }} accessibilityLabel={`Side with ${game[k].name}`} onPress={() => { tick(); setMine(k); }} className={cn("min-h-[44px] flex-1 items-center justify-center rounded-full border active:opacity-70", mine === k ? "border-primary bg-primary" : "border-edge-20 bg-pane-5")}>
            <Text className="font-bodys text-[13px] text-foreground">{game[k].abbr}</Text>
          </Pressable>
        ))}
      </View>
      <View accessible accessibilityLabel={`${game.away.abbr} ${taps.away} taps, ${game.home.abbr} ${taps.home} taps`} className="h-[26px] flex-row items-center justify-between overflow-hidden rounded-full bg-pane-10 px-[10px]">
        <LinearGradient colors={[tone.redDeep, tone.redTop]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${(taps.away / total) * 100}%` }} />
        <Text className="font-bodys text-[10px] text-foreground">{game.away.abbr} {taps.away}</Text>
        <Text className="font-bodys text-[10px] text-foreground">{taps.home} {game.home.abbr}</Text>
      </View>
      <Pressable dark accessibilityRole="button" accessibilityState={{ disabled: !mine }} disabled={!mine} onPress={() => { if (!mine) return; tick(); setTaps((t) => ({ ...t, [mine]: t[mine] + 1 })); }} className={cn("min-h-[46px] flex-row items-center justify-center gap-[6px] overflow-hidden rounded-full active:opacity-80", mine ? "" : "opacity-50")}>
        <LinearGradient colors={[tone.redTop, tone.redDeep]} style={fill} />
        <Icon sf="bolt.fill" md="bolt" size={16} />
        <Text className="font-bodys text-[14px] text-foreground">{mine ? `Tap for ${game[mine].abbr}!` : "Pick a side to play"}</Text>
      </Pressable>
      <View accessibilityLabel="Battle chat" className="gap-[6px]">
        {chat.length ? (
          chat.slice(-8).map((m) => (
            <View key={m.id} className={cn("max-w-[85%] rounded-[14px] px-[10px] py-[7px]", m.side === "home" ? "self-end bg-primary/35" : "self-start bg-pane-10")}>
              <Text className="font-bodys text-[9px] text-foreground/70">{game[m.side].abbr} fan</Text>
              <Text className="font-body text-[11px] leading-[15px] text-foreground">{m.text}</Text>
            </View>
          ))
        ) : (
          <View className="flex-row items-center gap-[5px]">
            <Icon sf="bubble.left" md="chat_bubble" size={12} color={c.mutedForeground} />
            <Text className="flex-1 font-body text-[11px] text-foreground/70">No messages yet — start the rivalry.</Text>
          </View>
        )}
      </View>
      <View className="flex-row items-center gap-[6px]">
        <TextInput
          accessibilityLabel="Battle chat message"
          maxLength={200}
          editable={!!mine}
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={send}
          returnKeyType="send"
          placeholder={mine ? `Talk for ${game[mine].abbr}…` : "Pick a side to chat"}
          placeholderTextColor={c.mutedForeground}
          className="min-h-[44px] flex-1 rounded-full border border-edge-15 bg-pane-5 px-[14px] font-body text-[13px] text-foreground"
        />
        <Pressable dark accessibilityRole="button" accessibilityLabel="Send message" accessibilityState={{ disabled: !ready }} disabled={!ready} onPress={send} className={cn("h-[44px] w-[44px] items-center justify-center rounded-full bg-primary active:opacity-70", ready ? "" : "opacity-50")}>
          <Icon sf="paperplane.fill" md="send" size={15} />
        </Pressable>
      </View>
    </View>
  );
}

export default function GameScreen() {
  const { league, id } = useParams<{ league: string; id: string }>();
  const insets = useSafeAreaInsets();
  const bar = useBarHeight();
  const { circles, toggleCircle } = useSession();
  const { data, failed, valid, retry } = useGame(String(league), String(id), 30, 30_000);
  const [playing, setPlaying] = useState<Highlight | null>(null);
  const game = data?.game;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Screen back>
        <ScrollView className="flex-1" keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="never" contentContainerStyle={{ paddingTop: bar + space.inline, paddingBottom: insets.bottom + space.pause }}>
          <View className="gap-item px-inset" style={readable}>
            {failed ? (
              <GameNotice onRetry={valid ? retry : undefined}>This game couldn't be loaded. Try another score from the home screen.</GameNotice>
            ) : !data ? (
              <GameSkeleton />
            ) : !game ? (
              <GameNotice onRetry={retry}>Game details are unavailable right now.</GameNotice>
            ) : (
              <>
                <Board game={game} homeWin={data.homeWin} />
                <LiveGameCard game={game} score={false} />
                {game.state !== "post" ? (
                  <GameCta sf="sparkles" md="auto_awesome" title="Find watch parties & events" note="Tailgates, specials, player meetups and parties for this game" onPress={go({ pathname: "/game/[league]/[id]/events", params: { league: game.league, id: game.eventId } })} />
                ) : null}

                <GameHeading sf="play.circle" md="play_circle">Highlights</GameHeading>
                {playing?.video ? <ClipPlayer uri={playing.video} poster={playing.thumb} link={playing.link} title={playing.title} /> : null}
              </>
            )}
          </View>
          {game && data ? (
            <>
              {data.highlights.length ? (
                <FlatList
                  horizontal
                  data={data.highlights}
                  keyExtractor={(h) => h.id}
                  showsHorizontalScrollIndicator={false}
                  className="pt-item"
                  contentContainerStyle={{ paddingHorizontal: space.inset, gap: 10 }}
                  renderItem={({ item }) => <Clip clip={item} onPress={() => (item.video ? setPlaying(item) : item.link ? WebBrowser.openBrowserAsync(item.link).catch(() => {}) : undefined)} />}
                />
              ) : (
                <Text className="px-inset pt-item font-body text-[11px] text-foreground/70">No highlights posted yet for this game.</Text>
              )}
              <View className="gap-item px-inset pt-item" style={readable}>
                <Pressable accessibilityRole="link" onPress={() => WebBrowser.openBrowserAsync(data.link).catch(() => {})} hitSlop={8} className="min-h-[44px] flex-row items-center gap-inline self-start active:opacity-70">
                  <Text className="font-body text-[11px] text-foreground/80">Full game coverage</Text>
                  <Icon sf="arrow.up.right.square" md="open_in_new" size={12} />
                </Pressable>

                <GameHeading sf="person.2.fill" md="group">Join a team circle</GameHeading>
                <View className="flex-row gap-[10px]">
                  {SIDES.map((k) => {
                    const team = teamByName(game[k].name);
                    const joined = team ? circles.includes(team.id) : false;
                    return (
                      <View key={k} className="flex-1 items-center gap-[6px] rounded-[22px] border border-edge-15 bg-pane-5 px-stack py-item">
                        <Image cachePolicy="memory-disk" source={game[k].logo} style={{ width: 34, height: 34 }} contentFit="contain" />
                        <Text className="text-center font-bodys text-[11px] leading-[15px] text-foreground">{team ? `${team.name} Fan Circle` : `${game[k].name} fans`}</Text>
                        {team ? (
                          <>
                            <Pressable dark={!joined} accessibilityRole="button" accessibilityLabel={joined ? `Leave ${team.name} Fan Circle` : `Join ${team.name} Fan Circle`} onPress={() => { tick(); toggleCircle(team.id); }} className={cn("min-h-[44px] items-center justify-center rounded-full px-margin active:opacity-70", joined ? "border border-edge-20 bg-pane-10" : "bg-primary")}>
                              <Text className="font-bodys text-[12px] text-foreground">{joined ? "Joined" : "Join circle"}</Text>
                            </Pressable>
                            <Pressable accessibilityRole="link" accessibilityLabel={`Open ${team.name} Fan Circle`} onPress={go({ pathname: "/team/[id]", params: { id: team.id } })} className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-70">
                              <Text className="font-body text-[10px] text-foreground/70 underline">Open</Text>
                            </Pressable>
                          </>
                        ) : (
                          <Text className="font-body text-[10px] text-foreground/60">Circle coming soon</Text>
                        )}
                      </View>
                    );
                  })}
                </View>

                <GameHeading sf="flame.fill" md="local_fire_department">Circle Battle</GameHeading>
                <Battle game={game} />
              </View>
            </>
          ) : null}
        </ScrollView>
      </Screen>
    </KeyboardAvoidingView>
  );
}
