import { Dark } from "@/components/fc/Dark";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useIsFocused } from "expo-router";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FlatList, RefreshControl, Share, Text, useWindowDimensions, View } from "react-native";
import { Pressable } from "@/components/fc/Press";
import { go } from "@/lib/go";

import Animated from "react-native-reanimated";

import { Ticket, Users, UsersRound, Utensils } from "lucide-react-native";

import { Carousel, type Way } from "@/components/fc/Carousel";
import { DriftRow } from "@/components/fc/DriftRow";
import { FEED_SHAPE, FeedVideo } from "@/components/fc/FeedVideo";
import { FeaturedGame, isFeatured, NextGame } from "@/components/fc/NextGame";
import { Tilt } from "@/components/fc/Tilt";
import { EventCard, glass, Icon, Screen, SectionTitle, useBarHeight, useHomeBarHeight, useTabPadding } from "@/components/fc/parts";
import { EVENTS, eventById, type FanEvent, HOME, img, RESTAURANTS, teamByName, upcoming } from "@/lib/content";
import { tick } from "@/lib/haptics";
import { ago, cardEvery, compactCount, loadFeed, type Post, sampleLikes, unseen } from "@/lib/highlights";
import { readable, READABLE_WIDTH } from "@/lib/layout";
import { useEntrance } from "@/lib/motion";
import { queueReels } from "@/lib/reels";
import { type Game, leagueMark, liveFirst, liveNow, loadScores } from "@/lib/scores";
import { useSession } from "@/lib/session";
import { LiveGameCard } from "@/components/fc/LiveField";
import { space, tone, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

// The website's four cards, in its order, with its icons and photo crops.
const WAYS: Way[] = [
  { key: "tickets", title: "Game Tickets", lines: ["Game", "Tickets"], Icon: Ticket, focus: { left: "50%", top: "18%" }, about: "Search upcoming games and find seats. Tickets are bought on SeatGeek.", photo: img(HOME.tickets), open: go("/tickets") },
  { key: "bars", title: "Restaurants & Bars", lines: ["Restaurants", "& Bars"], Icon: Utensils, focus: { left: "52%", top: "50%" }, about: "Sports bars and restaurants showing the game, with game day deals.", photo: img(HOME.bars), open: go({ pathname: "/discover", params: { show: "Where to Watch" } }) },
  { key: "circles", title: "Fan Circles", lines: ["Fan", "Circles"], Icon: Users, focus: { left: "46%", top: "40%" }, about: "Join the fans of your teams: posts, schedules and events in one place.", photo: img(HOME.circles), open: go("/circles") },
  { key: "watch", title: "Watch Parties", lines: ["Watch", "Parties"], Icon: UsersRound, focus: { left: "57%", top: "50%" }, about: "Sample watch parties near you, by team and by game.", photo: img(HOME.watch), open: go({ pathname: "/discover", params: { show: "Watch Parties" } }) },
];

const SCORE_W = 168;
/** The website's compact glass scoreboard: league and clock on top, a row per team, the red play ring at the right. */
function ScoreCard({ game }: { game: Game }) {
  const c = useThemeColors();
  const live = game.state === "in";
  const mark = leagueMark(game.league);
  return (
    <Tilt radius={15} max={6}>
      <Pressable
        accessibilityRole="link"
        accessibilityHint="Opens the game page"
        onPress={go({ pathname: "/game/[league]/[id]", params: { league: game.league, id: game.eventId } })}
        accessibilityLabel={`${game.league}. ${game.away.name} ${game.away.score}, ${game.home.name} ${game.home.score}. ${game.detail}`}
        className="h-[62px] justify-center overflow-hidden rounded-[15px] border border-edge-25 bg-card/70 pl-[13px] pr-[44px] active:opacity-80"
        style={{ width: SCORE_W }}
      >
        <LinearGradient colors={[tone.shine, tone.none]} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />
        <View className="h-[13px] flex-row items-center gap-[5px]">
          {mark ? <Image cachePolicy="memory-disk" source={mark} style={{ width: 11, height: 11 }} contentFit="contain" /> : null}
          <Text className="font-bodys text-[8.3px] leading-[11px] text-foreground">{game.league}</Text>
          <Text className={cn("flex-1 text-right text-[8.3px] leading-[11px]", live ? "font-bodys text-primary" : "font-bodym text-foreground/60")} numberOfLines={1}>
            {live ? `LIVE • ${game.detail}` : game.detail}
          </Text>
        </View>
        {[game.away, game.home].map((side, i) => (
          <View key={i} className="h-[18px] flex-row items-center gap-[9px] pl-[2px]">
            <Image cachePolicy="memory-disk" source={side.logo} style={{ width: 16, height: 16 }} contentFit="contain" />
            <Text className="flex-1 font-bodys text-[10.4px] leading-[14px] text-foreground">{side.abbr}</Text>
            <Text className="min-w-[18px] font-bodys text-[12.4px] leading-[15px] text-foreground" style={{ fontVariant: ["tabular-nums"] }}>
              {game.state === "pre" ? "–" : side.score}
            </Text>
          </View>
        ))}
        <View pointerEvents="none" className="absolute right-[11px] top-[22px] h-[23px] w-[23px] items-center justify-center rounded-full border-[1.5px]" style={{ borderColor: tone.redTop, boxShadow: `0px 0px 8px ${tone.redGlow}` }}>
          <Icon sf="play.fill" md="play_arrow" size={9} color={tone.redTop} />
        </View>
      </Pressable>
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

const fill = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const;
/**
 * A highlight in the feed, laid out as Instagram lays out a post: the clip runs edge to edge with who posted it over its
 * top corner, then the action row, the caption and how long ago. The like total is the website's sample figure.
 */
const PostCard = memo(function PostCard({ post, active, onOpen }: { post: Post; active: boolean; onOpen: (key: string) => void }) {
  const c = useThemeColors();
  const { liked, saved, toggleLiked, toggleSaved } = useSession();
  const mine = liked.includes(post.key);
  const kept = saved.includes(post.key);
  const when = ago(post.date);
  return (
    <Dark>
      <View>
        <FeedVideo uri={post.clip.video!} poster={post.clip.thumb} link={post.clip.link} title={post.clip.title} active={active} onOpen={() => onOpen(post.key)} />
        <LinearGradient pointerEvents="none" colors={[tone.shadeSoft, tone.clear]} style={{ position: "absolute", top: 0, left: 0, right: 0, height: 96 }} />
        <View pointerEvents="none" className="absolute left-item right-item top-item flex-row items-center gap-stack">
          <View className="h-[38px] w-[38px] items-center justify-center overflow-hidden rounded-full border-[1.5px] border-foreground/80">
            <View style={fill} className="bg-background/70" />
            <Image cachePolicy="memory-disk" source={post.teamLogo} style={{ width: 24, height: 24 }} contentFit="contain" transition={200} />
          </View>
          <View className="flex-1">
            <Text className="font-head text-[14px] leading-[18px] text-foreground" numberOfLines={1}>{post.teamName}</Text>
            <Text className="font-body text-[11.5px] leading-[15px] text-foreground/90" numberOfLines={1}>Highlight · {post.league} · {post.result} vs {post.opponent}</Text>
          </View>
        </View>
      </View>
      <View className="flex-row items-center px-[6px] pt-inline">
        <Pressable accessibilityRole="button" accessibilityState={{ selected: mine }} accessibilityLabel={mine ? "Unlike" : "Like"} onPress={() => { tick(); toggleLiked(post.key); }} className="min-h-[44px] min-w-[44px] flex-row items-center gap-[6px] px-[8px] active:opacity-70">
          <Icon sf={mine ? "heart.fill" : "heart"} md="favorite" size={25} color={mine ? c.primary : c.foreground} />
          <Text className="font-bodys text-[13px] text-foreground" style={{ fontVariant: ["tabular-nums"] }}>{compactCount(sampleLikes(post.key) + (mine ? 1 : 0))}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Share this highlight" onPress={() => Share.share({ message: post.clip.link ? `${post.clip.title} ${post.clip.link}` : post.clip.title }).catch(() => {})} className="min-h-[44px] min-w-[44px] items-center justify-center px-[8px] active:opacity-70">
          <Icon sf="paperplane" md="send" size={23} />
        </Pressable>
        <View className="flex-1" />
        <Pressable accessibilityRole="button" accessibilityState={{ selected: kept }} accessibilityLabel={kept ? "Remove from saved" : "Save this highlight"} onPress={() => { tick(); toggleSaved(post.key); }} className="min-h-[44px] min-w-[44px] items-center justify-center px-[8px] active:opacity-70">
          <Icon sf={kept ? "bookmark.fill" : "bookmark"} md="bookmark" size={23} />
        </Pressable>
      </View>
      <View className="gap-inline px-[14px] pb-stack">
        <Text className="font-body text-[13.5px] leading-[19px] text-foreground">
          <Text className="font-head text-foreground">{post.teamName} </Text>
          {post.clip.title}
        </Text>
        {when ? <Text className="font-body text-[11.5px] leading-[15px] text-muted-foreground">{when}</Text> : null}
      </View>
    </Dark>
  );
});

/** The website's heavier titles for the lower Home sections, with their small corner link. */
function LowerTitle({ children, action }: { children: string; action?: { label: string; onPress: () => void } }) {
  return (
    <View className="min-h-[44px] flex-row items-center justify-between px-inset pb-stack">
      <Text accessibilityRole="header" className="flex-1 font-headb text-[17px] leading-[22px] text-foreground" style={{ letterSpacing: -0.3 }}>{children}</Text>
      {action ? (
        <Pressable accessibilityRole="button" onPress={action.onPress} hitSlop={12} className="min-h-[28px] flex-row items-center gap-inline active:opacity-70">
          <Text className="font-body text-[10.5px] text-foreground/70">{action.label}</Text>
          <Icon sf="arrow.up.right" md="north_east" size={11} />
        </Pressable>
      ) : null}
    </View>
  );
}

type Row = Post | FanEvent;
const isPost = (row: Row): row is Post => "clip" in row;

export default function HomeScreen() {
  const c = useThemeColors();
  const tabPad = useTabPadding();
  // Home starts where the website's does: right under its 66px header, with the carousel 14px below.
  const pad = { ...tabPad, paddingTop: useHomeBarHeight() };
  const bar = useBarHeight();
  const enter = useEntrance("home");
  const { going, circles } = useSession();
  const [games, setGames] = useState<Game[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [posts, setPosts] = useState<Post[] | null>(null);
  const [feedFailed, setFeedFailed] = useState(false);
  const [more, setMore] = useState<"idle" | "loading" | "done">("idle");
  const [playing, setPlaying] = useState<string | null>(null);
  // Live Now shows the games in progress; See All brings in the rest of today, as on the website.
  const [allGames, setAllGames] = useState(false);

  const loadPosts = useCallback(() => {
    setFeedFailed(false);
    setMore("idle");
    return loadFeed().then(setPosts).catch(() => setFeedFailed(true));
  }, []);
  const load = useCallback((fresh = false) => {
    setFailed(false);
    return Promise.all([loadScores(fresh).then(setGames).catch(() => setFailed(true)), loadPosts()]);
  }, [loadPosts]);
  useEffect(() => {
    load();
  }, [load]);
  // While Home is open the scores are read again every half minute, so a game that starts gets its live field.
  const open = useIsFocused();
  useEffect(() => {
    if (!open) return;
    const t = setInterval(() => loadScores().then(setGames).catch(() => {}), 30000);
    return () => clearInterval(t);
  }, [open]);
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

  const soon = useMemo(() => upcoming(EVENTS).slice(0, 10), []);
  const mine = useMemo(() => going.map(eventById).filter((e) => e !== undefined), [going]);
  // The featured matchup leads while the scores still list it as upcoming or live, as on the website.
  const featured = games?.find((g) => isFeatured(g) && g.state !== "post");
  const next = games?.find((g) => g.state === "pre");
  const row = useMemo(() => (games ? liveNow(games, allGames) : []), [games, allGames]);
  // Every game in progress gets its own live field; a team is the fan's once they joined its circle, and those lead.
  const liveAll = useMemo(() => liveFirst(games ?? [], (g) => [g.home, g.away].some((t) => circles.includes(teamByName(t.name)?.id ?? ""))), [games, circles]);
  const column = Math.min(useWindowDimensions().width, READABLE_WIDTH);
  const liveW = column - space.inset * 2 - (liveAll.length > 1 ? 28 : 0);
  const anyLive = row.some((g) => g.state === "in");
  const moreGames = games ? games.length > liveNow(games).length : false;
  const rows = useMemo<Row[]>(() => cardEvery<Row, Row>(posts ?? [], upcoming(EVENTS).filter((e) => !e.isWatchParty)), [posts]);

  // Everything above the feed is built once per change to its own data, not each time a different video starts playing.
  const header = useMemo(() => (
          <View>

        <Animated.View entering={enter(0)}>
          <Carousel ways={WAYS} />
        </Animated.View>

        <Animated.View entering={enter(1)}>
        <View className="pt-[9px]">
          <SectionTitle compact live={anyLive || games === null} action={moreGames || allGames ? { label: allGames ? "Live Only" : "See All", onPress: () => setAllGames((v) => !v) } : undefined}>{anyLive || games === null ? "Live Now" : "Today's Games"}</SectionTitle>
          {failed ? (
            <View className="gap-item px-inset">
              <Text className="font-body text-[15px] leading-[22px] text-muted-foreground">Scores couldn't load. Check your connection and try again.</Text>
              <Pressable accessibilityRole="button" onPress={() => load(true)} className={cn("min-h-[44px] items-center justify-center self-start rounded-full px-margin active:opacity-70", glass)}>
                <Text className="font-bodys text-[15px] text-foreground">Retry</Text>
              </Pressable>
            </View>
          ) : games === null ? (
            <View className="flex-row gap-stack px-inset">
              {[0, 1, 2].map((i) => <View key={i} className="h-[62px] rounded-[15px] bg-muted" style={{ width: SCORE_W }} />)}
            </View>
          ) : row.length === 0 ? (
            <Quiet>No games today.</Quiet>
          ) : (
            <View className="pb-[6px] pt-[3px]">
              <DriftRow always data={row} keyExtractor={(g) => g.id} itemWidth={SCORE_W} gap={8} speed={34} accessibilityLabel="Live scores" renderItem={(game) => <ScoreCard game={game} />} />
            </View>
          )}
        </View>
        </Animated.View>

        {liveAll.length ? (
          <View className="pt-[12px]">
            <SectionTitle compact live>Live Games</SectionTitle>
            {/* Only the cards near the screen are built, so only those follow their game. */}
            <FlatList
              horizontal
              data={liveAll}
              keyExtractor={(g) => g.id}
              showsHorizontalScrollIndicator={false}
              snapToInterval={liveW + space.item}
              decelerationRate="fast"
              initialNumToRender={2}
              maxToRenderPerBatch={2}
              windowSize={3}
              accessibilityLabel={liveAll.length === 1 ? "1 game on now" : `${liveAll.length} games on now`}
              contentContainerStyle={{ paddingHorizontal: space.inset, gap: space.item, alignItems: "flex-start" }}
              renderItem={({ item }) => <View style={{ width: liveW }}><LiveGameCard game={item} /></View>}
            />
          </View>
        ) : null}

        {mine.length ? (
          <View className="pt-margin">
            <SectionTitle compact>You're Going</SectionTitle>
            <View className="gap-item px-inset">
              {mine.map((e) => <EventCard key={e.id} event={e} />)}
            </View>
          </View>
        ) : null}

        <Animated.View entering={enter(2)}>
        <View className="pt-[15px]">
          <SectionTitle compact action={{ label: "See All Games", onPress: go("/tickets") }}>Your Next Game</SectionTitle>
          {featured ? <View className="-mt-[8px]"><FeaturedGame game={featured} /></View> : next ? <NextGame game={next} /> : <Quiet>{games === null && !failed ? "Loading your next game…" : "No upcoming game yet."}</Quiet>}
        </View>
        </Animated.View>

        <View className="pt-group">
          <LowerTitle action={{ label: "See all", onPress: go({ pathname: "/discover", params: { show: "Where to Watch" } }) }}>Recommended Restaurants</LowerTitle>
          <FlatList
            horizontal
            data={RESTAURANTS}
            keyExtractor={(r) => r.id}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: space.inset, gap: space.item }}
            renderItem={({ item }) => (
              <Pressable accessibilityRole="button" accessibilityLabel={`${item.name}. ${item.detail}. Sample`} onPress={go({ pathname: "/discover", params: { show: "Where to Watch" } })} style={{ width: 228 }}>
                <Tilt radius={26}>
                  <Dark className="h-[286px] justify-between overflow-hidden rounded-[26px] border border-edge-20 bg-card p-[18px]">
                    <Image cachePolicy="memory-disk" source={img(item.image)} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} contentFit="cover" transition={200} />
                    <LinearGradient colors={[tone.shadeSoft, tone.clear, tone.shade]} locations={[0, 0.45, 1]} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />
                    <Text className="font-headr text-[20px] leading-[24px] text-foreground" numberOfLines={2}>{item.name}</Text>
                    <View className="flex-row items-center gap-stack">
                      <Icon sf="fork.knife" md="restaurant" size={12} />
                      <Text className="flex-1 font-body text-[11px] text-foreground/90" numberOfLines={1}>{item.detail} · Sample</Text>
                    </View>
                  </Dark>
                </Tilt>
              </Pressable>
            )}
          />
        </View>

        <View className="pt-group">
          <LowerTitle action={{ label: "See all", onPress: go("/discover") }}>Events for you</LowerTitle>
          <FlatList
            horizontal
            data={soon}
            keyExtractor={(e) => e.id}
            renderItem={({ item }) => <EventCard event={item} width={316} />}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: space.inset, gap: space.item }}
          />
        </View>

        <View className="px-inset pt-group">
          <Text accessibilityRole="header" className="font-headb text-[17px] leading-[22px] text-foreground" style={{ letterSpacing: -0.3 }}>For You</Text>
          <Text className="font-body text-[10.5px] text-foreground/60">Real highlights, most talked-about first · like totals are samples</Text>
        </View>
          </View>
  // The entrance only matters as the screen first appears.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ), [liveAll, liveW, games, failed, anyLive, mine, featured, next, soon, load, row, allGames, moreGames]);
  // A tap on a clip opens the full-screen viewer on it, with the rest of the feed to swipe through; the feed rests meanwhile.
  const focused = useIsFocused();
  const openReel = useCallback((key: string) => {
    queueReels(posts ?? [], key);
    router.push("/reels");
  }, [posts]);
  const renderRow = useCallback(({ item }: { item: Row }) => (isPost(item) ? <PostCard post={item} active={focused && playing === item.key} onOpen={openReel} /> : <View className="px-inset"><EventCard event={item} /></View>), [playing, focused, openReel]);

  return (
    <Screen search home>
      <FlatList
        className="flex-1"
        data={rows}
        keyExtractor={(row) => (isPost(row) ? row.key : `event-${row.id}`)}
        contentContainerStyle={[pad, readable, { gap: space.inset }]}
        refreshControl={<RefreshControl refreshing={refreshing} progressViewOffset={bar} tintColor={c.foreground} onRefresh={() => { setRefreshing(true); load(true).finally(() => setRefreshing(false)); }} />}
        onViewableItemsChanged={seen}
        viewabilityConfig={viewability}
        onEndReached={loadMore}
        onEndReachedThreshold={1.5}
        renderItem={renderRow}
        initialNumToRender={2}
        maxToRenderPerBatch={3}
        windowSize={7}
        ListHeaderComponent={header}
        ListEmptyComponent={
          feedFailed ? (
            <View className="gap-item px-inset">
              <Text className="font-body text-[15px] leading-[22px] text-muted-foreground">Highlights couldn't load. Check your connection and try again.</Text>
              <Pressable accessibilityRole="button" onPress={loadPosts} className={cn("min-h-[44px] items-center justify-center self-start rounded-full px-margin active:opacity-70", glass)}>
                <Text className="font-bodys text-[15px] text-foreground">Retry</Text>
              </Pressable>
            </View>
          ) : posts === null ? (
            <View className="gap-inset">
              {[0, 1].map((i) => <View key={i} className="bg-muted" style={{ aspectRatio: FEED_SHAPE }} />)}
            </View>
          ) : (
            <Quiet>No highlights right now. Pull down to look again.</Quiet>
          )
        }
        ListFooterComponent={
          more === "loading" ? <View className="bg-muted" style={{ aspectRatio: FEED_SHAPE }} /> : more === "done" && rows.length ? <Text className="px-inset text-center font-body text-[12px] text-muted-foreground">You're all caught up.</Text> : undefined
        }
      />

    </Screen>
  );
}
