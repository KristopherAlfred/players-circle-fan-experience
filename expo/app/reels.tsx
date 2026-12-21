import { Dark } from "@/components/fc/Dark";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { memo, useEffect, useRef, useState } from "react";
import { FlatList, Share, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { canPlayClips, ReelVideo } from "@/components/fc/FeedVideo";
import { Pressable } from "@/components/fc/Press";
import { Icon } from "@/components/fc/parts";
import { teamByName } from "@/lib/content";
import { compactCount, type Post, sampleLikes } from "@/lib/highlights";
import { queuedReels } from "@/lib/reels";
import { setSound, useSound } from "@/lib/sound";
import { useSession } from "@/lib/session";
import { tone, useThemeColors } from "@/lib/theme";

const fill = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const;
const round = "h-[44px] w-[44px] items-center justify-center rounded-full border border-edge-25 bg-black/40";

function Action({ sf, md, label, text, on, onPress }: { sf: Parameters<typeof Icon>[0]["sf"]; md: Parameters<typeof Icon>[0]["md"]; label: string; text: string; on?: boolean; onPress: () => void }) {
  const c = useThemeColors();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={on === undefined ? undefined : { selected: on }} onPress={onPress} className="min-w-[52px] items-center gap-[4px] active:opacity-70">
      <View className={round}>
        <Icon sf={sf} md={md} size={22} color={on ? c.primary : c.foreground} />
      </View>
      <Text className="font-bodys text-[10px] text-foreground" style={{ fontVariant: ["tabular-nums"], color: on ? c.primary : c.foreground }}>{text}</Text>
    </Pressable>
  );
}

/** One full-screen video: the whole clip on black, who posted it and the caption at the bottom left, the actions down the right. */
const Slide = memo(function Slide({ post, height, active, muted, bottom }: { post: Post; height: number; active: boolean; muted: boolean; bottom: number }) {
  const { liked, saved, toggleLiked, toggleSaved } = useSession();
  const [paused, setPaused] = useState(false);
  // A video left behind starts again from playing when the fan swipes back to it.
  useEffect(() => {
    if (!active) setPaused(false);
  }, [active]);
  const mine = liked.includes(post.key);
  const kept = saved.includes(post.key);
  const team = teamByName(post.teamName);
  const stopped = active && paused;
  const who = (
    <>
      <View className="h-[36px] w-[36px] items-center justify-center overflow-hidden rounded-full border border-edge-30 bg-foreground/15">
        <Image cachePolicy="memory-disk" source={post.teamLogo} style={{ width: 26, height: 26 }} contentFit="contain" />
      </View>
      <View className="shrink">
        <Text className="font-head text-[13px] leading-[17px] text-foreground" numberOfLines={1}>{post.teamName}</Text>
        <Text className="font-body text-[10.5px] leading-[14px] text-foreground/70" numberOfLines={1}>Highlight · {post.league} · {post.result} vs {post.opponent}</Text>
      </View>
    </>
  );
  return (
    <View style={{ height }} className="overflow-hidden bg-black">
      <ReelVideo uri={post.clip.video!} poster={post.clip.thumb} active={active} muted={muted} paused={paused} />
      <LinearGradient pointerEvents="none" colors={[tone.clear, tone.shade]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "45%" }} />
      <Pressable accessibilityRole="button" accessibilityLabel={stopped ? "Play video" : "Pause video"} peek={false} onPress={() => setPaused((p) => !p)} style={fill} className="items-center justify-center">
        {stopped ? (
          <View className="h-[64px] w-[64px] items-center justify-center rounded-full border border-edge-25 bg-black/50">
            <Icon sf="play.fill" md="play_arrow" size={26} />
          </View>
        ) : null}
      </Pressable>
      <View pointerEvents="box-none" className="absolute left-[16px] right-[76px] gap-[8px]" style={{ bottom: bottom + 26 }}>
        {team ? (
          <Pressable accessibilityRole="link" accessibilityLabel={`Open ${post.teamName} profile`} onPress={() => router.replace({ pathname: "/team/[id]", params: { id: team.id } })} className="min-h-[44px] flex-row items-center gap-[10px] self-start active:opacity-70">
            {who}
          </Pressable>
        ) : (
          <View pointerEvents="none" className="min-h-[44px] flex-row items-center gap-[10px]">{who}</View>
        )}
        <Text pointerEvents="none" className="font-body text-[12.5px] leading-[18px] text-foreground" numberOfLines={3}>{post.clip.title}</Text>
      </View>
      <View className="absolute right-[8px] items-center gap-[14px]" style={{ bottom: bottom + 26 }}>
        <Action sf={mine ? "heart.fill" : "heart"} md="favorite" label={mine ? "Unlike" : "Like"} text={compactCount(sampleLikes(post.key) + (mine ? 1 : 0))} on={mine} onPress={() => toggleLiked(post.key)} />
        <Action sf="paperplane" md="send" label="Share this highlight" text="Share" onPress={() => Share.share({ message: post.clip.link ? `${post.clip.title} ${post.clip.link}` : post.clip.title }).catch(() => {})} />
        <Action sf={kept ? "bookmark.fill" : "bookmark"} md="bookmark" label={kept ? "Remove from saved" : "Save this highlight"} text={kept ? "Saved" : "Save"} on={kept} onPress={() => toggleSaved(post.key)} />
      </View>
    </View>
  );
});

/** The feed's videos full screen, one per swipe, as the website's viewer shows them. */
export default function ReelsScreen() {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [{ posts, start }] = useState(queuedReels);
  const [active, setActive] = useState(start);
  // The viewer opens with sound; once the fan changes it here, every video in the app follows.
  const shared = useSound();
  const [touched, setTouched] = useState(false);
  const sound = touched ? shared : true;
  const seen = useRef(({ viewableItems }: { viewableItems: { isViewable: boolean; index?: number | null }[] }) => {
    const on = viewableItems.find((v) => v.isViewable && v.index != null);
    if (on?.index != null) setActive(on.index);
  }).current;
  const viewability = useRef({ itemVisiblePercentThreshold: 60 }).current;
  const close = () => (router.canGoBack() ? router.back() : router.replace("/"));
  const top = insets.top + 8;

  return (
    <Dark className="flex-1 bg-black">
      {posts.length ? (
        <FlatList
          data={posts}
          keyExtractor={(p) => p.key}
          renderItem={({ item, index }) => <Slide post={item} height={height} active={index === active} muted={!sound} bottom={insets.bottom} />}
          getItemLayout={(_, index) => ({ length: height, offset: height * index, index })}
          initialScrollIndex={start}
          pagingEnabled
          decelerationRate="fast"
          showsVerticalScrollIndicator={false}
          onViewableItemsChanged={seen}
          viewabilityConfig={viewability}
          initialNumToRender={1}
          maxToRenderPerBatch={2}
          windowSize={3}
        />
      ) : (
        <View className="flex-1 items-center justify-center gap-[12px] px-[24px]">
          <Text className="text-center font-body text-[15px] leading-[22px] text-foreground/80">Videos open here from the Home feed.</Text>
          <Pressable accessibilityRole="button" onPress={() => router.replace("/")} className="min-h-[44px] items-center justify-center rounded-full border border-edge-25 px-[20px] active:opacity-70">
            <Text className="font-bodys text-[15px] text-foreground">Go to Home</Text>
          </Pressable>
        </View>
      )}
      <Pressable accessibilityRole="button" accessibilityLabel="Close video" onPress={close} className={`absolute left-[12px] ${round} active:opacity-70`} style={{ top }}>
        <Icon sf="xmark" md="close" size={18} />
      </Pressable>
      {posts.length && canPlayClips ? (
        <Pressable accessibilityRole="button" accessibilityLabel={sound ? "Turn sound off" : "Turn sound on"} onPress={() => { setTouched(true); setSound(!sound); }} className={`absolute right-[12px] ${round} active:opacity-70`} style={{ top }}>
          <Icon sf={sound ? "speaker.wave.2.fill" : "speaker.slash.fill"} md={sound ? "volume_up" : "volume_off"} size={16} />
        </Pressable>
      ) : null}
    </Dark>
  );
}
