import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Linking, ScrollView, Text, View } from "react-native";
import { Pressable } from "@/components/fc/Press";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GameCta, GameNotice, GameRowLink, GameSkeleton, useGame } from "@/components/fc/GameParts";
import { Tilt } from "@/components/fc/Tilt";
import { Icon, Screen, useBarHeight } from "@/components/fc/parts";
import { EVENTS, type GameDayIdea, img, teamByName } from "@/lib/content";
import { gameDayIdeas, type GameDayMode, PHASE_LABEL, PHASES, saveIdea, switchAlert, useGamePlan, venueDirections } from "@/lib/gameDay";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { space, tone } from "@/lib/theme";
import { cn } from "@/lib/utils";

const fill = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const;
type IconProps = Parameters<typeof Icon>[0];
const ICONS: Record<GameDayIdea["kind"], Pick<IconProps, "sf" | "md">> = {
  tailgate: { sf: "party.popper.fill", md: "celebration" }, party: { sf: "party.popper.fill", md: "celebration" }, special: { sf: "fork.knife", md: "restaurant" }, players: { sf: "star.fill", md: "star" },
  meetup: { sf: "person.2.fill", md: "group" }, family: { sf: "person.2.fill", md: "group" }, "watch-party": { sf: "tv", md: "tv" }, perk: { sf: "ticket", md: "confirmation_number" },
};
const MODES: { key: GameDayMode; label: string; icon: Pick<IconProps, "sf" | "md"> }[] = [
  { key: "going", label: "I'm going", icon: { sf: "ticket", md: "confirmation_number" } },
  { key: "watching", label: "Watching with fans", icon: { sf: "tv", md: "tv" } },
];

function IdeaCard({ idea, added, onToggle }: { idea: GameDayIdea; added: boolean; onToggle: () => void }) {
  const gold = idea.premium;
  return (
    <Tilt radius={20} max={4}>
      <View className={cn("flex-row items-center gap-[11px] overflow-hidden rounded-[20px] border p-item", gold ? "" : "border-foreground/15")} style={gold ? { borderColor: tone.goldWash } : undefined}>
        <LinearGradient colors={[gold ? tone.goldWash : tone.shine, tone.none]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={fill} />
        <View className={cn("h-[36px] w-[36px] items-center justify-center rounded-full", gold ? "" : "bg-primary/20")} style={gold ? { backgroundColor: tone.goldWash } : undefined}>
          <Icon {...ICONS[idea.kind]} size={17} color={gold ? tone.gold : tone.awayRim} />
        </View>
        <View className="flex-1 gap-[2px]">
          <Text className="font-bodys text-[13px] leading-[17px] text-foreground">{idea.title}</Text>
          <Text className="font-body text-[11px] leading-[15px] text-foreground/75">{idea.note}</Text>
          <Text className="font-body text-[9px] leading-[12px] text-foreground/50">{gold ? "Players Circle · sample listing" : "Sample listing · not confirmed"}</Text>
        </View>
        {gold ? (
          <Pressable accessibilityRole="link" accessibilityLabel="Unlock Players Circle" onPress={() => router.navigate("/players")} className="min-h-[44px] flex-row items-center justify-center gap-inline rounded-full border px-item active:opacity-70" style={{ borderColor: tone.goldWash }}>
            <Icon sf="crown.fill" md="workspace_premium" size={14} color={tone.gold} />
            <Text className="font-bodys text-[11px]" style={{ color: tone.gold }}>Unlock</Text>
          </Pressable>
        ) : (
          <Pressable accessibilityRole="button" accessibilityState={{ selected: added }} accessibilityLabel={`${added ? "Remove from" : "Add to"} game plan: ${idea.title}`} onPress={() => { tick(); onToggle(); }} className={cn("min-h-[44px] flex-row items-center justify-center gap-inline rounded-full px-item active:opacity-70", added ? "bg-primary" : "border border-foreground/20 bg-foreground/10")}>
            <Icon sf={added ? "checkmark" : "plus"} md={added ? "check" : "add"} size={14} />
            <Text className="font-bodys text-[11px] text-foreground">{added ? "Added" : "Add"}</Text>
          </Pressable>
        )}
      </View>
    </Tilt>
  );
}

const Label = ({ children }: { children: string }) => (
  <Text accessibilityRole="header" className="font-bodys text-[11px] uppercase text-foreground/60" style={{ letterSpacing: 1.3 }}>{children}</Text>
);

/** Everything happening around one game, for fans going to it and fans watching elsewhere. */
export default function GameDayScreen() {
  const { league, id } = useLocalSearchParams<{ league: string; id: string }>();
  const insets = useSafeAreaInsets();
  const bar = useBarHeight();
  const plan = useGamePlan();
  const [mode, setMode] = useState<GameDayMode>("going");
  const { data, failed, valid, retry } = useGame(String(league), String(id), 0);
  const game = data?.game;

  const body = () => {
    if (failed) return <GameNotice onRetry={valid ? retry : undefined}>This game couldn't be loaded. Try another game from the scores.</GameNotice>;
    if (!data) return <GameSkeleton />;
    if (!game) return <GameNotice onRetry={retry}>Game details are unavailable right now.</GameNotice>;
    const gameId = `${league}-${id}`;
    const saved = plan.saved[gameId] ?? [];
    const alertOn = plan.alerts.includes(gameId);
    const ideas = gameDayIdeas({ league: game.league, state: game.state, home: game.home.name, away: game.away.name, city: data.venue?.city }, mode);
    const directions = venueDirections(data.venue?.name, data.venue?.city);
    const teams = [game.away, game.home].map((s) => teamByName(s.name)).filter((t) => t !== undefined);
    const when = data.date ? new Date(data.date).toLocaleString(undefined, { weekday: "long", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : game.detail;
    // A team's watch party is shown only when the website's samples include one.
    const parties = teams.flatMap((t) => EVENTS.filter((e) => e.isWatchParty && e.teams.includes(t.name)).slice(0, 1));
    return (
      <>
        <View className="min-h-[190px] justify-end overflow-hidden rounded-[26px] border border-foreground/15 bg-card">
          <Image cachePolicy="memory-disk" source={data.venue?.image} style={fill} contentFit="cover" transition={200} />
          <LinearGradient colors={[tone.clear, tone.veil]} locations={[0, 0.62]} style={fill} />
          <View className="gap-[3px] px-inset pb-inset pt-[60px]">
            <Text className="font-bodys text-[9px] uppercase text-primary" style={{ letterSpacing: 1.6 }}>{game.league} · Game day guide</Text>
            <View accessible accessibilityRole="header" accessibilityLabel={`${game.away.name} at ${game.home.name}`} className="flex-row items-center gap-stack py-[4px]">
              <Image cachePolicy="memory-disk" source={game.away.logo} style={{ width: 30, height: 30 }} contentFit="contain" />
              <Text className="font-headb text-[26px] leading-[32px] text-foreground">{game.away.abbr}</Text>
              <Text className="font-bodym text-[13px] text-foreground/70">at</Text>
              <Text className="font-headb text-[26px] leading-[32px] text-foreground">{game.home.abbr}</Text>
              <Image cachePolicy="memory-disk" source={game.home.logo} style={{ width: 30, height: 30 }} contentFit="contain" />
            </View>
            <Text className="font-bodys text-[13px] leading-[17px] text-foreground">{when}</Text>
            {data.venue ? (
              <View className="flex-row items-center gap-[5px]">
                <Icon sf="mappin" md="location_on" size={12} />
                <Text className="flex-1 font-body text-[12px] leading-[16px] text-foreground/75">{data.venue.name}{data.venue.city ? ` · ${data.venue.city}` : ""}</Text>
              </View>
            ) : null}
          </View>
        </View>

        {game.state === "post" ? (
          <>
            <Text className="font-body text-[10px] leading-[14px] text-foreground/50">This game is over, so there are no more events to plan for it.</Text>
            <GameCta sf="sparkles" md="auto_awesome" title="Watch the highlights" note="Relive this game" onPress={() => router.replace({ pathname: "/game/[league]/[id]", params: { league: game.league, id: game.eventId } })} />
          </>
        ) : (
          <>
            <View accessibilityRole="tablist" accessibilityLabel="How are you watching?" className="flex-row gap-inline rounded-full border border-foreground/15 bg-foreground/5 p-[4px]">
              {MODES.map((m) => {
                const on = mode === m.key;
                return (
                  <Pressable key={m.key} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => { tick(); setMode(m.key); }} className="min-h-[44px] flex-1 flex-row items-center justify-center gap-[6px] overflow-hidden rounded-full active:opacity-80">
                    {on ? <LinearGradient colors={[tone.redTop, tone.redDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={fill} /> : null}
                    <Icon {...m.icon} size={14} />
                    <Text className={cn("font-bodys text-[12px]", on ? "text-foreground" : "text-foreground/70")}>{m.label}</Text>
                  </Pressable>
                );
              })}
            </View>

            <View className="flex-row gap-stack">
              {mode === "going" && directions ? (
                <Pressable accessibilityRole="link" accessibilityLabel={`Directions to ${data.venue?.name}`} onPress={() => Linking.openURL(directions).catch(() => {})} className="min-h-[52px] flex-1 flex-row items-center gap-[9px] rounded-[18px] border border-foreground/15 bg-foreground/5 px-item py-[10px] active:opacity-70">
                  <Icon sf="location.fill" md="navigation" size={15} color={tone.awayRim} />
                  <View className="flex-1">
                    <Text className="font-bodys text-[12px] leading-[16px] text-foreground">Directions</Text>
                    <Text className="font-body text-[10px] leading-[13px] text-foreground/60" numberOfLines={1}>{data.venue?.name}</Text>
                  </View>
                </Pressable>
              ) : null}
              <Pressable accessibilityRole="button" accessibilityState={{ selected: alertOn }} onPress={() => { tick(); switchAlert(gameId); }} className={cn("min-h-[52px] flex-1 flex-row items-center gap-[9px] rounded-[18px] border px-item py-[10px] active:opacity-70", alertOn ? "border-primary/60 bg-primary/15" : "border-foreground/15 bg-foreground/5")}>
                <Icon sf={alertOn ? "bell.badge.fill" : "bell"} md={alertOn ? "notifications_active" : "notifications"} size={15} color={tone.awayRim} />
                <View className="flex-1">
                  <Text className="font-bodys text-[12px] leading-[16px] text-foreground">{alertOn ? "Pop-up alerts on" : "Alert me to pop-ups"}</Text>
                  <Text className="font-body text-[10px] leading-[13px] text-foreground/60" numberOfLines={1}>{alertOn ? "Preview · this visit only" : "New events for this game"}</Text>
                </View>
              </Pressable>
            </View>

            {saved.length ? (
              <View className="flex-row items-center gap-[6px]">
                <Icon sf="checkmark" md="check" size={13} color={tone.awayRim} />
                <Text className="flex-1 font-bodys text-[12px] text-primary">{saved.length} {saved.length === 1 ? "thing" : "things"} in your game plan</Text>
              </View>
            ) : null}

            {PHASES.map((phase) => {
              const list = ideas.filter((i) => i.phase === phase);
              if (!list.length) return null;
              return (
                <View key={phase} className="gap-stack pt-inline">
                  <Label>{PHASE_LABEL[phase]}</Label>
                  {list.map((i) => <IdeaCard key={i.id} idea={i} added={saved.includes(i.id)} onToggle={() => saveIdea(gameId, i.id)} />)}
                  {phase === "during" && mode === "watching"
                    ? parties.map((p) => <GameRowLink key={p.id} image={img(p.image)} title={p.title} note={`${p.city} · sample watch party`} onPress={() => router.push({ pathname: "/event/[id]", params: { id: p.id } })} />)
                    : null}
                </View>
              );
            })}

            {teams.length ? (
              <View className="gap-stack pt-inline">
                <Label>Ask the fans who know</Label>
                {teams.map((t) => <GameRowLink key={t.id} logo image={img(t.logo)} title={`${t.name} Fan Circle`} note="Local tips, meetups and last-minute plans" onPress={() => router.push({ pathname: "/team/[id]", params: { id: t.id } })} />)}
              </View>
            ) : null}

            <Text className="font-body text-[10px] leading-[14px] text-foreground/50">Events shown here are samples of what hosts, venues and teams will post for each game. Nothing is booked or confirmed yet.</Text>
          </>
        )}
      </>
    );
  };

  return (
    <Screen back>
      <ScrollView className="flex-1" contentInsetAdjustmentBehavior="never" contentContainerStyle={{ paddingTop: bar + space.inline, paddingBottom: insets.bottom + space.pause }}>
        <View className="gap-[14px] px-inset" style={readable}>{body()}</View>
      </ScrollView>
    </Screen>
  );
}
