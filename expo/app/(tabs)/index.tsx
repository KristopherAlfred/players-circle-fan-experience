import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FlatList, Pressable, RefreshControl, Share, Text, View } from "react-native";

import Animated from "react-native-reanimated";

import { Carousel, type Way } from "@/components/fc/Carousel";
import { DriftRow } from "@/components/fc/DriftRow";
import { FeedVideo } from "@/components/fc/FeedVideo";
import { Tilt } from "@/components/fc/Tilt";
import { EventCard, glass, Icon, Screen, SectionTitle, useTabPadding } from "@/components/fc/parts";
import { EVENTS, eventById, type FanEvent, HOME, img, RESTAURANTS, upcoming } from "@/lib/content";
import { tick } from "@/lib/haptics";
import { cardEvery, compactCount, loadFeed, type Post, sampleLikes, unseen } from "@/lib/highlights";
import { readable } from "@/lib/layout";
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
    <Tilt>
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
    </Tilt>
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

/** A highlight in the feed: who won, the clip, and a like kept on this phone. The total is the website's sample figure. */
function PostCard({ post, active }: { post: Post; active: boolean }) {
  const c = useThemeColors();
  const { liked, toggleLiked } = useSession();
  const mine = liked.includes(post.key);
  return (
    <View className={cn("mx-inset overflow-hidden rounded-card", glass)}>
      <View className="flex-row items-center gap-item p-item">
        <View className="h-[40px] w-[40px] items-center justify-center rounded-full bg-foreground/10">
          <Image source={post.teamLogo} style={{ width: 28, height: 28 }} contentFit="contain" transition={200} />
        </View>
        <View className="flex-1">
          <Text className="font-head text-[14px] leading-[19px] text-foreground" numberOfLines={1}>{post.teamName}</Text>
          <Text className="font-body text-[11px] text-foreground/70" numberOfLines={1}>{post.league} · {post.result} vs {post.opponent}</Text>
        </View>
      </View>
      <FeedVideo uri={post.clip.video!} poster={post.clip.thumb} link={post.clip.link} title={post.clip.title} active={active} />
      <Text className="px-item pt-item font-body text-[14px] leading-[20px] text-foreground">{post.clip.title}</Text>
      <View className="flex-row items-center px-inline">
        <Pressable accessibilityRole="button" accessibilityState={{ selected: mine }} accessibilityLabel={mine ? "Unlike" : "Like"} onPress={() => { tick(); toggleLiked(post.key); }} className="min-h-[44px] flex-row items-center gap-stack px-stack active:opacity-70">
          <Icon sf={mine ? "heart.fill" : "heart"} md="favorite" size={20} color={mine ? c.primary : c.foreground} />
          <Text className="font-bodym text-[13px] text-foreground" style={{ fontVariant: ["tabular-nums"] }}>{compactCount(sampleLikes(post.key) + (mine ? 1 : 0))}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Share this highlight" onPress={() => Share.share({ message: post.clip.link ? `${post.clip.title} ${post.clip.link}` : post.clip.title }).catch(() => {})} className="min-h-[44px] flex-row items-center gap-stack px-stack active:opacity-70">
          <Icon sf="square.and.arrow.up" size={18} />
          <Text className="font-bodym text-[13px] text-foreground">Share</Text>
        </Pressable>
      </View>
    </View>
  );
}

type Row = Post | FanEvent;
const isPost = (row: Row): row is Post => "clip" in row;

export default function HomeScreen() {
  const c = useThemeColors();
  const pad = useTabPadding();
  const enter = useEntrance("home");
  const { going } = useSession();
  const [games, setGames] = useState<Game[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [posts, setPosts] = useState<Post[] | null>(null);
  const [feedFailed, setFeedFailed] = useState(false);
  const [more, setMore] = useState<"idle" | "loading" | "done">("idle");
  const [playing, setPlaying] = useState<string | null>(null);

  const loadPosts = useCallback(() => {
    setFeedFailed(false);
    setMore("idle");
    return loadFeed().then(setPosts).catch(() => setFeedFailed(true));
  }, []);
  const load = useCallback(() => {
    setFailed(false);
    return Promise.all([loadScores().then(setGames).catch(() => setFailed(true)), loadPosts()]);
  }, [loadPosts]);
  useEffect(() => {
    load();
  }, [load]);
  // Reaching the end looks further back for clips the fan has not seen; once it finds none the feed says so.
  const loadMore = () => {
    if (more !== "idle" || !posts?.length) return;
    setMore("loading");
    loadFeed(true)
      .then((found) => {
        const fresh = unseen(found, posts);
        setPosts([...posts, ...fresh]);
        setMore("done");
      })
      .catch(() => setMore("done"));
  };
  // Only the video nearest the middle of the screen plays.
  const seen = useRef(({ viewableItems }: { viewableItems: { isViewable: boolean; key: string; item: unknown }[] }) => {
    const first = viewableItems.find((v) => v.isViewable && typeof v.item === "object" && v.item !== null && "clip" in v.item);
    setPlaying(first ? String(first.key) : null);
  }).current;
  const viewability = useRef({ itemVisiblePercentThreshold: 75 }).current;

  const soon = upcoming(EVENTS).slice(0, 10);
  const mine = going.map(eventById).filter((e) => e !== undefined);
  const next = games?.find((g) => g.state === "pre");
  const rows = useMemo<Row[]>(() => cardEvery<Row, Row>(posts ?? [], upcoming(EVENTS).filter((e) => !e.isWatchParty)), [posts]);

  return (
    <Screen search>
      <FlatList
        className="flex-1"
        data={rows}
        keyExtractor={(row) => (isPost(row) ? row.key : `event-${row.id}`)}
        contentContainerStyle={[pad, readable, { gap: space.inset }]}
        refreshControl={<RefreshControl refreshing={refreshing} tintColor={c.foreground} onRefresh={() => { setRefreshing(true); load().finally(() => setRefreshing(false)); }} />}
        onViewableItemsChanged={seen}
        viewabilityConfig={viewability}
        onEndReached={loadMore}
        onEndReachedThreshold={1.5}
        renderItem={({ item }) => (isPost(item) ? <PostCard post={item} active={playing === item.key} /> : <View className="px-inset"><EventCard event={item} /></View>)}
        ListHeaderComponent={
          <View>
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

        <View className="pt-group">
          <SectionTitle action={{ label: "See all", onPress: () => router.navigate({ pathname: "/discover", params: { show: "Where to Watch" } }) }}>Recommended Restaurants</SectionTitle>
          <FlatList
            horizontal
            data={RESTAURANTS}
            keyExtractor={(r) => r.id}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: space.inset, gap: space.item }}
            renderItem={({ item }) => (
              <Pressable accessibilityRole="button" accessibilityLabel={`${item.name}. ${item.detail}`} onPress={() => router.navigate({ pathname: "/discover", params: { show: "Where to Watch" } })} style={{ width: 220 }}>
                <Tilt>
                  <View className="h-[150px] justify-end overflow-hidden rounded-card border border-foreground/15 bg-card p-item">
                    <Image source={img(item.image)} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} contentFit="cover" transition={200} />
                    <LinearGradient colors={["transparent", "rgba(9,9,11,0.92)"]} locations={[0.3, 1]} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />
                    <Text className="font-head text-[15px] leading-[20px] text-foreground" numberOfLines={1}>{item.name}</Text>
                    <Text className="font-body text-[11px] text-foreground/80" numberOfLines={1}>{item.detail}</Text>
                  </View>
                </Tilt>
              </Pressable>
            )}
          />
        </View>

        <View className="px-inset pt-group">
          <Text accessibilityRole="header" className="font-head text-[17px] leading-[22px] text-foreground">For You</Text>
          <Text className="font-body text-[11px] text-foreground/70">Real highlights, most talked-about first · like totals are samples</Text>
        </View>
          </View>
        }
        ListEmptyComponent={
          feedFailed ? (
            <View className="gap-item px-inset">
              <Text className="font-body text-[15px] leading-[22px] text-muted-foreground">Highlights couldn't load. Check your connection and try again.</Text>
              <Pressable accessibilityRole="button" onPress={loadPosts} className={cn("min-h-[44px] items-center justify-center self-start rounded-full px-margin active:opacity-70", glass)}>
                <Text className="font-bodys text-[15px] text-foreground">Retry</Text>
              </Pressable>
            </View>
          ) : posts === null ? (
            <View className="gap-inset px-inset">
              {[0, 1].map((i) => <View key={i} className="h-[300px] rounded-card bg-muted" />)}
            </View>
          ) : (
            <Quiet>No highlights right now. Pull down to look again.</Quiet>
          )
        }
        ListFooterComponent={
          more === "loading" ? <View className="mx-inset h-[300px] rounded-card bg-muted" /> : more === "done" && rows.length ? <Text className="px-inset text-center font-body text-[12px] text-muted-foreground">You're all caught up.</Text> : undefined
        }
      />

    </Screen>
  );
}
