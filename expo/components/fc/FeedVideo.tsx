import { requireOptionalNativeModule } from "expo";
import { Image } from "expo-image";
import * as WebBrowser from "expo-web-browser";
import { type ReactNode, useEffect, useState } from "react";
import { Platform, Text, View } from "react-native";
import { Pressable } from "@/components/fc/Press";

import { Icon } from "./parts";

// The video part is new to the app: a phone that has not updated yet shows the picture and opens the clip in the browser.
const hasVideo = Platform.OS === "web" || requireOptionalNativeModule("ExpoVideo") != null;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const video = hasVideo ? (require("expo-video") as typeof import("expo-video")) : null;
// Width and height are spelled out: a browser otherwise sizes a video by its own shape.
const fill = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, width: "100%", height: "100%" } as const;
/** The shape of a post in the feed: tall, as Instagram's are. */
export const FEED_SHAPE = 4 / 5;
// Broadcast clips are wide; this stands in until the clip's picture reports its own shape.
const WIDE = 16 / 9;

/**
 * A clip shown whole inside a taller frame: the clip sits in the middle in its own shape, over a soft blurred copy of
 * its picture that fills the rest, so the post is tall without cutting anything off.
 */
function Framed({ poster, frame, children }: { poster?: string; frame: number; children?: ReactNode }) {
  const [shape, setShape] = useState(WIDE);
  return (
    <View style={fill} className="items-center justify-center overflow-hidden bg-black">
      <Image cachePolicy="memory-disk" source={poster} style={fill} contentFit="cover" blurRadius={28} />
      <View style={fill} className="bg-black/45" />
      <View style={[{ aspectRatio: shape }, shape >= frame ? { width: "100%" } : { height: "100%" }]}>
        <Image cachePolicy="memory-disk" source={poster} style={fill} contentFit="cover" transition={200} onLoad={(e) => (e.source?.width && e.source?.height ? setShape(e.source.width / e.source.height) : undefined)} />
        {children}
      </View>
    </View>
  );
}

function Playing({ uri, muted }: { uri: string; muted: boolean }) {
  const player = video!.useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = true;
  });
  // Start once the clip can play; asking earlier is ignored in the browser.
  useEffect(() => {
    player.play();
    const sub = player.addListener("statusChange", ({ status }) => {
      if (status === "readyToPlay") player.play();
    });
    return () => sub.remove();
  }, [player]);
  useEffect(() => {
    player.muted = muted;
  }, [player, muted]);
  const View_ = video!.VideoView;
  return <View_ player={player} style={fill} contentFit="contain" nativeControls={false} />;
}

/** A feed video as the website plays it: only the one in the middle of the screen plays, silent until tapped, with no player controls. */
export function FeedVideo({ uri, poster, link, title, active, tag, onOpen }: { uri: string; poster?: string; link?: string; title: string; active: boolean; tag?: string; /** Opens the full-screen viewer; the sound button then stands by itself. */ onOpen?: () => void }) {
  const [muted, setMuted] = useState(true);
  useEffect(() => {
    if (!active) setMuted(true);
  }, [active]);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={!hasVideo ? `${title}. Watch in the browser` : onOpen ? `${title}. Open full screen` : `${title}. ${muted ? "Turn sound on" : "Turn sound off"}`}
      onPress={() => (!hasVideo ? (link ? WebBrowser.openBrowserAsync(link).catch(() => {}) : undefined) : onOpen ? onOpen() : setMuted((m) => !m))}
      className="overflow-hidden bg-card"
      style={{ aspectRatio: FEED_SHAPE }}
    >
      <Framed poster={poster} frame={FEED_SHAPE}>{hasVideo && active ? <Playing uri={uri} muted={muted} /> : null}</Framed>
      {tag ? (
        <View pointerEvents="none" className="absolute right-item top-item min-h-[24px] flex-row items-center gap-inline rounded-full bg-background/70 px-item">
          <Icon sf="play.fill" md="play_arrow" size={10} />
          <Text className="font-bodym text-[10px] text-foreground">{tag}</Text>
        </View>
      ) : null}
      {hasVideo && onOpen && active ? (
        <Pressable accessibilityRole="button" accessibilityLabel={muted ? "Turn sound on" : "Turn sound off"} onPress={() => setMuted((m) => !m)} className="absolute bottom-0 right-0 h-[52px] w-[52px] items-center justify-center active:opacity-70">
          <View className="h-[32px] w-[32px] items-center justify-center rounded-full border border-foreground/20 bg-background/70">
            <Icon sf={muted ? "speaker.slash.fill" : "speaker.wave.2.fill"} md={muted ? "volume_off" : "volume_up"} size={14} />
          </View>
        </Pressable>
      ) : (
        <View pointerEvents="none" className="absolute bottom-item right-item h-[32px] min-w-[32px] border border-foreground/20 flex-row items-center justify-center gap-inline rounded-full bg-background/70 px-stack">
          <Icon sf={!hasVideo || !active ? "play.fill" : muted ? "speaker.slash.fill" : "speaker.wave.2.fill"} md={!hasVideo || !active ? "play_arrow" : muted ? "volume_off" : "volume_up"} size={14} />
          {!hasVideo ? <Text className="font-bodys text-[11px] text-foreground">Watch</Text> : null}
        </View>
      )}
    </Pressable>
  );
}

function Controlled({ uri }: { uri: string }) {
  const player = video!.useVideoPlayer(uri, (p) => {
    p.loop = false;
  });
  useEffect(() => {
    player.play();
    const sub = player.addListener("statusChange", ({ status }) => {
      if (status === "readyToPlay") player.play();
    });
    return () => sub.remove();
  }, [player]);
  const View_ = video!.VideoView;
  return <View_ player={player} style={fill} contentFit="contain" nativeControls />;
}

/** One chosen clip with the player's own controls, as on the website's game page. Not for the feed. */
export function ClipPlayer({ uri, poster, link, title }: { uri: string; poster?: string; link?: string; title: string }) {
  return (
    <View accessibilityLabel={title} className="overflow-hidden rounded-[18px] bg-black" style={{ aspectRatio: 16 / 9 }}>
      <Image cachePolicy="memory-disk" source={poster} style={fill} contentFit="cover" />
      {hasVideo ? (
        <Controlled key={uri} uri={uri} />
      ) : (
        <Pressable accessibilityRole="button" accessibilityLabel={`${title}. Watch in the browser`} disabled={!link} onPress={() => (link ? WebBrowser.openBrowserAsync(link).catch(() => {}) : undefined)} className="flex-1 items-center justify-center bg-background/60 active:opacity-70">
          <Text className="px-inset text-center font-bodys text-[12px] text-foreground">{link ? "Update the app to play clips here. Tap to watch in the browser." : "Update the app to play clips here."}</Text>
        </Pressable>
      )}
    </View>
  );
}

function Reeling({ uri, muted, paused }: { uri: string; muted: boolean; paused: boolean }) {
  const player = video!.useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = muted;
  });
  useEffect(() => {
    if (paused) {
      player.pause();
      return;
    }
    player.play();
    const sub = player.addListener("statusChange", ({ status }) => {
      if (status === "readyToPlay") player.play();
    });
    return () => sub.remove();
  }, [player, paused]);
  useEffect(() => {
    player.muted = muted;
  }, [player, muted]);
  const View_ = video!.VideoView;
  return <View_ player={player} style={fill} contentFit="contain" nativeControls={false} />;
}

/** One slide of the full-screen viewer: the whole clip over its own blurred picture. Only the slide on screen mounts a player. */
export function ReelVideo({ uri, poster, active, muted, paused, frame }: { uri: string; poster?: string; active: boolean; muted: boolean; paused: boolean; /** The screen's width over its height. */ frame: number }) {
  return <Framed poster={poster} frame={frame}>{hasVideo && active ? <Reeling uri={uri} muted={muted} paused={paused} /> : null}</Framed>;
}
/** Whether this phone's app build can play clips inside the app. */
export const canPlayClips = hasVideo;
