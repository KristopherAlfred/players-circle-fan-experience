import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { type ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from "react-native";
import { Pressable } from "@/components/fc/Press";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FeaturedGame, isFeatured, NextGame } from "@/components/fc/NextGame";
import { glass, Icon, Screen, useBarHeight } from "@/components/fc/parts";
import { Tilt } from "@/components/fc/Tilt";
import { HOME, img, RESTAURANTS } from "@/lib/content";
import { readable } from "@/lib/layout";
import { type Game, gameTimeET, loadScores, loadUpcomingGames, matchupTitle, mergeGames, playoffRound, searchTicketGames, seatGeekUrl, TICKET_SEARCH_DAYS, ticketSearchDays, ticketSportConnected, ticketSportMatches, upcomingTicketGames } from "@/lib/scores";
import { tone, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

const MORE_SPORTS = ["All", "MLB", "NHL", "WNBA", "F1", "Tennis"];
const fill = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const;
const buy = (game: Game) => WebBrowser.openBrowserAsync(seatGeekUrl(game.home.name, game.away.name)).catch(() => {});
const kicker = (game: Game) => (playoffRound(game.note) ? `CFP · ${playoffRound(game.note)}` : game.league);

/** The website's section heading: a red icon, the title and a small link at the right. */
function Head({ sf, md, title, action }: { sf: Parameters<typeof Icon>[0]["sf"]; md?: Parameters<typeof Icon>[0]["md"]; title: string; action?: { label: string; onPress: () => void } }) {
  const c = useThemeColors();
  return (
    <View className="flex-row items-center justify-between gap-[7px] pb-[11px]">
      <View className="flex-1 flex-row items-center gap-[7px]">
        <Icon sf={sf} md={md} size={17} color={c.primary} />
        <Text accessibilityRole="header" className="font-head text-[16px] leading-[20px] text-foreground" style={{ letterSpacing: -0.2 }}>{title}</Text>
      </View>
      {action ? (
        <Pressable accessibilityRole="button" onPress={action.onPress} hitSlop={16} className="flex-row items-center gap-[2px] active:opacity-70">
          <Text className="font-body text-[9px] text-foreground/80">{action.label}</Text>
          <Icon sf="chevron.right" size={9} />
        </Pressable>
      ) : null}
    </View>
  );
}

/** One glass sport tile: the stadium photo, the league's mark and its name. */
function SportTile({ name, photo, logo, on, onPress }: { name: string; photo?: string; logo?: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={logo ? name : "More sports"} onPress={onPress} className="flex-1 active:opacity-80">
      <Tilt radius={12} max={9}>
        <View className={cn("h-[62px] items-center gap-[5px] overflow-hidden rounded-[12px] border bg-card pt-stack", on ? "border-foreground/80" : "border-foreground/30")}>
          {photo ? <Image cachePolicy="memory-disk" source={img(photo)} style={fill} contentFit="cover" transition={200} /> : null}
          <LinearGradient colors={photo ? [tone.clear, tone.floor, tone.shade] : [tone.blueWash, tone.night]} locations={photo ? [0, 0.46, 1] : [0, 1]} style={fill} />
          <View className="h-[28px] items-center justify-center self-stretch">
            {logo ? <Image cachePolicy="memory-disk" source={img(logo)} style={{ width: "74%", height: 28 }} contentFit="contain" /> : <Icon sf="ellipsis" md="more_horiz" size={22} />}
          </View>
          <Text className="font-bodys text-[9.5px] leading-[11px] text-foreground">{name}</Text>
        </View>
      </Tilt>
    </Pressable>
  );
}

/** The featured card's three buttons on this page: SeatGeek, the fan's circles and a reminder that is not connected yet. */
function HeroActions({ game }: { game: Game }) {
  const [note, setNote] = useState(false);
  const ghost = (label: string, icon: ReactNode, onPress: () => void, flex: number, open?: boolean) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={open === undefined ? undefined : { expanded: open }} onPress={onPress} style={{ flex }} className="active:opacity-80">
      <View className="h-[54px] items-center justify-center gap-[3px] rounded-[16px] border border-foreground/35 bg-foreground/10 px-[5px]">
        {icon}
        <Text className="text-center font-bodys text-[9px] leading-[11px] text-foreground" numberOfLines={1}>{label}</Text>
      </View>
    </Pressable>
  );
  return (
    <View className="px-[2px] pt-item">
      <View className="flex-row gap-[7px]">
        <Pressable accessibilityRole="link" accessibilityLabel={`Get tickets for ${matchupTitle(game)} on SeatGeek`} onPress={() => buy(game)} style={{ flex: 1.7 }} className="active:opacity-80">
          <View className="h-[54px] flex-row items-center justify-center gap-stack overflow-hidden rounded-[16px] border border-primary">
            <LinearGradient colors={[tone.redTop, tone.redDeep]} style={fill} />
            <Icon sf="ticket" md="confirmation_number" size={18} />
            <Text className="font-bodys text-[13px] text-foreground">Get Tickets</Text>
          </View>
        </Pressable>
        {ghost("Go With My Circle", <Icon sf="person.2" md="group" size={20} />, () => router.navigate("/circles"), 1)}
        {ghost("Set Reminder", <Icon sf="bell.badge" md="notification_add" size={20} />, () => setNote((v) => !v), 0.85, note)}
      </View>
      {note ? <Text accessibilityRole="alert" className="pt-stack text-center font-body text-[10px] leading-[14px] text-foreground/75">Reminders are not connected yet. No notification has been scheduled.</Text> : null}
    </View>
  );
}

function Logos({ game }: { game: Game }) {
  return (
    <View className="flex-row">
      <Image cachePolicy="memory-disk" source={game.home.logo} style={{ width: 34, height: 34 }} contentFit="contain" />
      <Image cachePolicy="memory-disk" source={game.away.logo} style={{ width: 34, height: 34, marginLeft: -6 }} contentFit="contain" />
    </View>
  );
}
function Copy({ game, venue }: { game: Game; venue?: boolean }) {
  return (
    <View className="flex-1 gap-[2px]">
      <Text className="font-bodys text-[8.4px] uppercase text-foreground/60" style={{ letterSpacing: 0.4 }}>{kicker(game)}</Text>
      <Text className="font-bodys text-[12px] leading-[15px] text-foreground" numberOfLines={1}>{matchupTitle(game)}</Text>
      <Text className="font-body text-[10px] leading-[13px] text-foreground/80">{gameTimeET(game.date)}</Text>
      {venue && game.venue ? <Text className="font-body text-[10px] leading-[13px] text-foreground/60" numberOfLines={1}>{game.venue}</Text> : null}
    </View>
  );
}
/** An upcoming game: the whole row opens it on SeatGeek, where tickets are bought. */
function GameRow({ game }: { game: Game }) {
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`${matchupTitle(game)}, ${gameTimeET(game.date)}. Buy on SeatGeek`} onPress={() => buy(game)}>
      <Tilt radius={16} max={4}>
        <View className={cn("min-h-[62px] flex-row items-center gap-[11px] rounded-[16px] px-item py-[9px]", glass)}>
          <Logos game={game} />
          <Copy game={game} />
          <Icon sf="ticket" md="confirmation_number" size={15} />
        </View>
      </Tilt>
    </Pressable>
  );
}
/** A search result, with its SeatGeek button. */
function ResultRow({ game }: { game: Game }) {
  return (
    <View className={cn("gap-[10px] rounded-[16px] p-item", glass)}>
      <View className="flex-row items-center gap-[11px]">
        <Logos game={game} />
        <Copy game={game} venue />
      </View>
      <Pressable accessibilityRole="link" accessibilityLabel={`Buy ${matchupTitle(game)} on SeatGeek`} onPress={() => buy(game)} className="min-h-[44px] flex-row items-center justify-center gap-stack overflow-hidden rounded-[14px] border border-primary active:opacity-80">
        <LinearGradient colors={[tone.redTop, tone.redDeep]} style={fill} />
        <Icon sf="ticket" md="confirmation_number" size={15} />
        <Text className="font-bodys text-[12px] text-foreground">Buy on SeatGeek</Text>
      </Pressable>
    </View>
  );
}

const Quiet = ({ children }: { children: string }) => <Text className="py-item text-center font-body text-[11px] leading-[16px] text-foreground/70">{children}</Text>;

/** Game Tickets as on the website: search, the featured game, Explore by Sport, sample venues and upcoming games. */
export default function TicketsScreen() {
  const insets = useSafeAreaInsets();
  const bar = useBarHeight();
  const c = useThemeColors();
  const [games, setGames] = useState<Game[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [text, setText] = useState("");
  const [sport, setSport] = useState("All");
  const [more, setMore] = useState(false);
  // The coming week is read only once the fan starts a search, then kept.
  const [week, setWeek] = useState<Game[] | null>(null);

  const load = useCallback(() => {
    setFailed(false);
    loadScores().then(setGames).catch(() => setFailed(true));
  }, []);
  useEffect(load, [load]);
  const searching = !!text.trim();
  useEffect(() => {
    if (!searching || week) return;
    let on = true;
    loadUpcomingGames(ticketSearchDays(Date.now())).then((g) => on && setWeek(g)).catch(() => on && setWeek([]));
    return () => {
      on = false;
    };
  }, [searching, week]);

  const all = useMemo(() => upcomingTicketGames(games ?? []), [games]);
  const found = useMemo(() => searchTicketGames(mergeGames(games ?? [], week ?? []), text).filter((g) => ticketSportMatches(g.league, sport)).slice(0, 40), [games, week, text, sport]);
  const shown = useMemo(() => all.filter((g) => ticketSportMatches(g.league, sport)).slice(0, 30), [all, sport]);
  const lead = all.find(isFeatured) ?? games?.find((g) => isFeatured(g) && g.state === "in") ?? all[0];
  const rows = searching ? found : shown;

  const header = (
    <View>
      <Text accessibilityRole="header" className="text-center font-headi text-[30px] leading-[35px] text-foreground" style={{ letterSpacing: -0.7 }}>Game Tickets</Text>
      <Text className="pt-[7px] text-center font-body text-[11px] leading-[16px] text-foreground/70">NBA, NFL, College, and More — Get In the Game.</Text>
      <View className={cn("mt-item h-[46px] flex-row items-center gap-[10px] rounded-full pl-inset pr-stack", glass)}>
        <Icon sf="magnifyingglass" size={17} color={c.mutedForeground} />
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Search teams, cities, venues or dates"
          placeholderTextColor={c.mutedForeground}
          returnKeyType="search"
          autoCorrect={false}
          accessibilityLabel="Search games and tickets"
          className="min-h-[44px] flex-1 font-body text-[14px] text-foreground"
        />
        {text ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => setText("")} className="h-[44px] w-[44px] items-center justify-center active:opacity-70">
            <Icon sf="xmark" md="close" size={14} />
          </Pressable>
        ) : null}
      </View>

      {searching ? null : lead ? (
        <View className="-mx-[13px] pt-[10px]">
          {isFeatured(lead) ? <FeaturedGame game={lead} link={false} footer={<HeroActions game={lead} />} /> : <NextGame game={lead} footer={<HeroActions game={lead} />} />}
        </View>
      ) : failed ? (
        <View className="items-center gap-item pt-inset">
          <Text className="text-center font-body text-[13px] leading-[18px] text-foreground/70">Games couldn't load. Check your connection and try again.</Text>
          <Pressable accessibilityRole="button" onPress={load} className={cn("min-h-[44px] items-center justify-center rounded-full px-margin active:opacity-70", glass)}>
            <Text className="font-bodys text-[13px] text-foreground">Retry</Text>
          </Pressable>
        </View>
      ) : games === null ? (
        <View className="mt-inset h-[300px] rounded-[24px] bg-muted" />
      ) : (
        <Quiet>No upcoming games right now.</Quiet>
      )}

      <View className="pt-[23px]">
        <Head sf="square.stack.3d.up" md="layers" title="Explore by Sport" action={{ label: "See All Sports", onPress: () => { setMore(true); setSport("All"); } }} />
        <View accessibilityRole="tablist" className="flex-row gap-[5px]">
          {HOME.sports.map((s) => <SportTile key={s.name} {...s} on={sport === s.name} onPress={() => setSport(sport === s.name ? "All" : s.name)} />)}
          <SportTile name="More" on={more} onPress={() => setMore((v) => !v)} />
        </View>
        {more ? (
          <ScrollView horizontal accessibilityRole="tablist" showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 7, paddingTop: 6 }}>
            {MORE_SPORTS.map((name) => (
              <Pressable key={name} accessibilityRole="tab" accessibilityState={{ selected: sport === name }} onPress={() => setSport(name)} className="min-h-[44px] min-w-[44px] justify-center active:opacity-70">
                <View className={cn("h-[34px] items-center justify-center rounded-full border px-[13px]", sport === name ? "border-blue-400/80 bg-blue-500/30" : "border-foreground/20 bg-foreground/5")}>
                  <Text className="font-bodym text-[10.6px] text-foreground">{name}</Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        ) : null}
      </View>

      {searching ? (
        <View className="pt-[23px]">
          <Head sf="ticket" md="confirmation_number" title={week ? `${found.length} ${found.length === 1 ? "Game" : "Games"} Found` : "Searching…"} action={sport !== "All" ? { label: "All Sports", onPress: () => setSport("All") } : undefined} />
        </View>
      ) : (
        <>
          <View className="pt-[23px]">
            <Head sf="fork.knife" md="restaurant" title="Restaurants & Bars" action={{ label: "Explore", onPress: () => router.navigate({ pathname: "/discover", params: { show: "Where to Watch" } }) }} />
            <Text className="-mt-[3px] pb-[9px] font-body text-[9px] leading-[13px] text-foreground/60">Sample venue ideas · not confirmed partners or reservations</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-[14px]" contentContainerStyle={{ paddingHorizontal: 14, gap: 9 }}>
              {RESTAURANTS.map((r) => (
                <Pressable key={r.id} accessibilityRole="link" accessibilityLabel={`${r.name}. Sample venue`} onPress={() => router.navigate({ pathname: "/discover", params: { show: "Where to Watch" } })}>
                  <Tilt radius={16} max={7}>
                    <View className="h-[126px] w-[126px] justify-end overflow-hidden rounded-[16px] border border-foreground/20 bg-card">
                      <Image cachePolicy="memory-disk" source={img(r.image)} style={fill} contentFit="cover" transition={200} />
                      <LinearGradient colors={[tone.clear, tone.shade]} locations={[0.35, 0.8]} style={fill} />
                      <View className="items-center px-stack pb-[10px]">
                        <Text className="text-center font-head text-[11px] leading-[13px] text-foreground" numberOfLines={2}>{r.name}</Text>
                        <Text className="pt-inline font-body text-[8px] leading-[10px] text-foreground/60">Sample venue</Text>
                      </View>
                    </View>
                  </Tilt>
                </Pressable>
              ))}
            </ScrollView>
          </View>
          <View className="pt-[23px]">
            <Head sf="calendar" md="calendar_today" title="Upcoming Games" action={sport !== "All" ? { label: "See All", onPress: () => setSport("All") } : undefined} />
          </View>
        </>
      )}
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Screen back>
        <FlatList
          className="flex-1"
          contentInsetAdjustmentBehavior="never"
          keyboardShouldPersistTaps="handled"
          data={rows}
          keyExtractor={(g) => g.id}
          contentContainerStyle={[readable, { paddingTop: bar + 14, paddingHorizontal: 14, paddingBottom: insets.bottom + 26 }]}
          renderItem={({ item }) => (searching ? <ResultRow game={item} /> : <GameRow game={item} />)}
          ItemSeparatorComponent={() => <View className="h-stack" />}
          ListHeaderComponent={header}
          ListEmptyComponent={
            <Quiet>
              {searching
                ? !week ? `Looking through the next ${TICKET_SEARCH_DAYS} days of games…` : `No upcoming ${sport === "All" ? "" : `${sport} `}games match "${text.trim()}" in the next ${TICKET_SEARCH_DAYS} days.`
                : games === null && !failed ? "Loading games…" : failed ? "Games couldn't load." : !ticketSportConnected(sport) ? `${sport} ticket events are not connected yet.` : `No upcoming ${sport === "All" ? "" : `${sport} `}games in the current feed.`}
            </Quiet>
          }
          ListFooterComponent={
            <Text className="pt-item text-center font-body text-[9.8px] leading-[15px] text-foreground/60">
              {searching && week ? "Real games from the live scores feed · purchases are completed on SeatGeek" : "Games, teams, seeds and times come from the live scores feed. Tickets are bought on SeatGeek."}
            </Text>
          }
        />
      </Screen>
    </KeyboardAvoidingView>
  );
}
