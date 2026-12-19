import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useEffect, useState } from "react";
import { FlatList, Pressable, RefreshControl, ScrollView, Text, useWindowDimensions, View } from "react-native";

import { EventCard, scrim, SectionTitle, useTabPadding } from "@/components/fc/parts";
import { Shelf } from "@/components/ui/Shelf";
import { EVENTS, eventById, HOME, img, upcoming } from "@/lib/content";
import { READABLE_WIDTH } from "@/lib/layout";
import { type Game, loadScores } from "@/lib/scores";
import { useSession } from "@/lib/session";
import { symbolProps } from "@/lib/symbols";
import { radius, space, useThemeColors } from "@/lib/theme";

const WAYS = [
  { key: "watch", title: "Watch Parties", symbol: "tv", android: "tv", photo: HOME.watch, open: () => router.navigate({ pathname: "/discover", params: { show: "Watch Parties" } }) },
  { key: "tickets", title: "Game Tickets", symbol: "ticket", android: "confirmation_number", photo: HOME.tickets, open: () => router.push("/tickets") },
  { key: "circles", title: "Fan Circles", symbol: "person.3", android: "groups", photo: HOME.circles, open: () => router.navigate("/circles") },
] as const;

function ScoreCard({ game }: { game: Game }) {
  const live = game.state === "in";
  return (
    <View
      accessible
      accessibilityLabel={`${game.league}. ${game.away.name} ${game.away.score}, ${game.home.name} ${game.home.score}. ${game.detail}`}
      className="w-[168px] gap-stack rounded-card border-hairline border-foreground/10 bg-card p-inset"
    >
      <View className="flex-row items-center justify-between">
        <Text className="text-[13px] font-semibold text-muted-foreground">{game.league}</Text>
        <Text className={live ? "text-[13px] font-bold text-primary" : "text-[13px] text-muted-foreground"} numberOfLines={1}>
          {live ? "LIVE" : game.detail}
        </Text>
      </View>
      {[game.away, game.home].map((side, i) => (
        <View key={i} className="flex-row items-center gap-stack">
          <Image source={side.logo} style={{ width: 26, height: 26 }} contentFit="contain" />
          <Text className="flex-1 text-[17px] font-semibold text-foreground">{side.abbr}</Text>
          <Text className="text-[17px] font-bold text-foreground" style={{ fontVariant: ["tabular-nums"] }}>
            {game.state === "pre" ? "" : side.score}
          </Text>
        </View>
      ))}
      {live ? <Text className="text-[13px] text-muted-foreground" numberOfLines={1}>{game.detail}</Text> : null}
    </View>
  );
}

export default function HomeScreen() {
  const c = useThemeColors();
  const pad = useTabPadding();
  const { width } = useWindowDimensions();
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

  const cardWidth = Math.min(width, READABLE_WIDTH) - 64;
  const soon = upcoming(EVENTS).slice(0, 10);
  const mine = going.map(eventById).filter((e) => e !== undefined);

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={pad}
      refreshControl={<RefreshControl refreshing={refreshing} tintColor={c.foreground} onRefresh={() => { setRefreshing(true); load().finally(() => setRefreshing(false)); }} />}
    >
      <View className="px-margin pb-inset">
        <Image source={img(HOME.logo)} style={{ width: 132, height: 30 }} contentFit="contain" contentPosition="left" accessibilityLabel="FanCircle" />
      </View>

      <Shelf
        data={WAYS}
        keyExtractor={(w) => w.key}
        itemWidth={cardWidth}
        effect="lift"
        accessibilityLabel="What's on FanCircle"
        renderItem={(way) => (
          <Pressable accessibilityRole="button" accessibilityLabel={way.title} onPress={way.open} className="active:opacity-80">
            <View className="overflow-hidden border-hairline border-foreground/15 bg-card" style={{ borderRadius: radius.hero, height: 400 }}>
              <Image source={img(way.photo)} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} contentFit="cover" transition={200} />
              <LinearGradient colors={scrim} locations={[0.45, 0.72, 1]} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />
              <View className="flex-1 flex-row items-end gap-item p-margin">
                <SymbolView {...symbolProps(way.symbol, { android: way.android })} size={28} tintColor={c.foreground} />
                <Text className="flex-1 text-[28px] font-bold leading-[34px] text-foreground">{way.title}</Text>
              </View>
            </View>
          </Pressable>
        )}
      />

      <View className="pt-group">
        <SectionTitle>Live Now</SectionTitle>
        {failed ? (
          <View className="gap-item px-margin">
            <Text className="text-[17px] leading-[22px] text-muted-foreground">Scores couldn't load. Check your connection and try again.</Text>
            <Pressable accessibilityRole="button" onPress={load} className="min-h-[44px] items-center justify-center self-start rounded-full bg-secondary px-margin active:opacity-70">
              <Text className="text-[17px] font-semibold text-foreground">Retry</Text>
            </Pressable>
          </View>
        ) : games === null ? (
          <View className="flex-row gap-item px-margin">
            {[0, 1, 2].map((i) => <View key={i} className="h-[124px] w-[168px] rounded-card bg-muted" />)}
          </View>
        ) : games.length === 0 ? (
          <Text className="px-margin text-[17px] leading-[22px] text-muted-foreground">No games on the board right now.</Text>
        ) : (
          <FlatList
            horizontal
            data={games}
            keyExtractor={(g) => g.id}
            renderItem={({ item }) => <ScoreCard game={item} />}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: space.margin, gap: space.item }}
          />
        )}
      </View>

      {mine.length ? (
        <View className="pt-group">
          <SectionTitle>You're Going</SectionTitle>
          <View className="gap-item px-margin">
            {mine.map((e) => <EventCard key={e.id} event={e} />)}
          </View>
        </View>
      ) : null}

      <View className="pt-group">
        <SectionTitle>Coming Up</SectionTitle>
        <FlatList
          horizontal
          data={soon}
          keyExtractor={(e) => e.id}
          renderItem={({ item }) => <EventCard event={item} width={236} tall />}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: space.margin, gap: space.item }}
        />
      </View>

      <View className="px-margin pt-group">
        <Text className="text-[13px] leading-[18px] text-muted-foreground">Events are samples while FanCircle is being connected. Scores are live.</Text>
      </View>
    </ScrollView>
  );
}
