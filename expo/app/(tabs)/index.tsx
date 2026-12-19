import { Image } from "expo-image";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { FlatList, Pressable, RefreshControl, ScrollView, Text, View } from "react-native";

import Animated from "react-native-reanimated";

import { Carousel, type Way } from "@/components/fc/Carousel";
import { DriftRow } from "@/components/fc/DriftRow";
import { EventCard, glass, Screen, SectionTitle, useTabPadding } from "@/components/fc/parts";
import { EVENTS, eventById, HOME, img, upcoming } from "@/lib/content";
import { useEntrance } from "@/lib/motion";
import { type Game, loadScores } from "@/lib/scores";
import { useSession } from "@/lib/session";
import { space, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

const WAYS: Way[] = [
  { key: "tickets", title: "Game Tickets", sf: "ticket", md: "confirmation_number", photo: img(HOME.tickets), open: () => router.push("/tickets") },
  { key: "bars", title: "Restaurants & Bars", sf: "fork.knife", md: "restaurant", photo: img(HOME.bars), open: () => router.navigate({ pathname: "/discover", params: { show: "Where to Watch" } }) },
  { key: "circles", title: "Fan Circles", sf: "person.2", md: "group", photo: img(HOME.circles), open: () => router.navigate("/circles") },
  { key: "watch", title: "Watch Parties", sf: "tv", md: "tv", photo: img(HOME.watch), open: () => router.navigate({ pathname: "/discover", params: { show: "Watch Parties" } }) },
];

function ScoreCard({ game }: { game: Game }) {
  const live = game.state === "in";
  return (
    <View
      accessible
      accessibilityLabel={`${game.league}. ${game.away.name} ${game.away.score}, ${game.home.name} ${game.home.score}. ${game.detail}`}
      className={cn("w-[164px] gap-stack rounded-card p-item", glass)}
    >
      <View className="flex-row items-center justify-between">
        <Text className="font-bodys text-[11px] text-muted-foreground">{game.league}</Text>
        <Text className={live ? "font-bodys text-[11px] text-primary" : "font-body text-[11px] text-muted-foreground"} numberOfLines={1}>
          {live ? "LIVE" : game.detail}
        </Text>
      </View>
      {[game.away, game.home].map((side, i) => (
        <View key={i} className="flex-row items-center gap-stack">
          <Image source={side.logo} style={{ width: 24, height: 24 }} contentFit="contain" />
          <Text className="flex-1 font-head text-[15px] text-foreground">{side.abbr}</Text>
          <Text className="font-headb text-[15px] text-foreground" style={{ fontVariant: ["tabular-nums"] }}>
            {game.state === "pre" ? "" : side.score}
          </Text>
        </View>
      ))}
      {live ? <Text className="font-body text-[11px] text-muted-foreground" numberOfLines={1}>{game.detail}</Text> : null}
    </View>
  );
}

/** The website's quiet glass line for a section with nothing to show. */
function Quiet({ children }: { children: string }) {
  return (
    <View className={cn("mx-inset min-h-[44px] items-center justify-center rounded-card px-inset", glass)}>
      <Text className="text-center font-body text-[12px] text-foreground/80">{children}</Text>
    </View>
  );
}

export default function HomeScreen() {
  const c = useThemeColors();
  const pad = useTabPadding();
  const enter = useEntrance("home");
  const { going } = useSession();
  const [games, setGames] = useState<Game[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    return loadScores().then(setGames).catch(() => setFailed(true));
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const soon = upcoming(EVENTS).slice(0, 10);
  const mine = going.map(eventById).filter((e) => e !== undefined);
  const next = games?.find((g) => g.state === "pre");

  return (
    <Screen search>
      <ScrollView
        className="flex-1"
        contentContainerStyle={pad}
        refreshControl={<RefreshControl refreshing={refreshing} tintColor={c.foreground} onRefresh={() => { setRefreshing(true); load().finally(() => setRefreshing(false)); }} />}
      >
        <Animated.View entering={enter(0)}>
          <Carousel ways={WAYS} />
        </Animated.View>

        <Animated.View entering={enter(1)}>
        <View className="pt-inset">
          <SectionTitle>Today's Games</SectionTitle>
          {failed ? (
            <View className="gap-item px-inset">
              <Text className="font-body text-[15px] leading-[22px] text-muted-foreground">Scores couldn't load. Check your connection and try again.</Text>
              <Pressable accessibilityRole="button" onPress={load} className={cn("min-h-[44px] items-center justify-center self-start rounded-full px-margin active:opacity-70", glass)}>
                <Text className="font-bodys text-[15px] text-foreground">Retry</Text>
              </Pressable>
            </View>
          ) : games === null ? (
            <View className="flex-row gap-item px-inset">
              {[0, 1, 2].map((i) => <View key={i} className="h-[112px] w-[164px] rounded-card bg-muted" />)}
            </View>
          ) : games.length === 0 ? (
            <Quiet>No games today.</Quiet>
          ) : (
            <DriftRow data={games} keyExtractor={(g) => g.id} itemWidth={164} accessibilityLabel="Live scores" renderItem={(game) => <ScoreCard game={game} />} />
          )}
        </View>
        </Animated.View>

        <Animated.View entering={enter(2)}>
        <View className="pt-margin">
          <SectionTitle action={{ label: "See All Games", onPress: () => router.push("/tickets") }}>Your Next Game</SectionTitle>
          {next ? (
            <Pressable accessibilityRole="button" accessibilityLabel={`${next.away.name} at ${next.home.name}, ${next.detail}. Find tickets`} onPress={() => router.push("/tickets")} className={cn("mx-inset flex-row items-center gap-item rounded-card p-item active:opacity-70", glass)}>
              <Image source={next.away.logo} style={{ width: 32, height: 32 }} contentFit="contain" />
              <Image source={next.home.logo} style={{ width: 32, height: 32 }} contentFit="contain" />
              <View className="flex-1">
                <Text className="font-head text-[15px] leading-[20px] text-foreground">{next.away.abbr} at {next.home.abbr}</Text>
                <Text className="font-body text-[12px] text-muted-foreground">{next.detail}</Text>
              </View>
            </Pressable>
          ) : (
            <Quiet>{games === null && !failed ? "Loading your next game…" : "No upcoming game yet."}</Quiet>
          )}
        </View>
        </Animated.View>

        {mine.length ? (
          <View className="pt-group">
            <SectionTitle>You're Going</SectionTitle>
            <View className="gap-item px-inset">
              {mine.map((e) => <EventCard key={e.id} event={e} />)}
            </View>
          </View>
        ) : null}

        <View className="pt-group">
          <SectionTitle action={{ label: "See all", onPress: () => router.navigate("/discover") }}>Events for you</SectionTitle>
          <FlatList
            horizontal
            data={soon}
            keyExtractor={(e) => e.id}
            renderItem={({ item }) => <EventCard event={item} width={300} />}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: space.inset, gap: space.item }}
          />
        </View>
      </ScrollView>
    </Screen>
  );
}
