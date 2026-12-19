import { requireOptionalNativeModule } from "expo";
import { Image } from "expo-image";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";

import { Icon } from "./parts";

// The video part is new to the app: a phone that has not updated yet shows the picture and opens the clip in the browser.
const hasVideo = Platform.OS === "web" || requireOptionalNativeModule("ExpoVideo") != null;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const video = hasVideo ? (require("expo-video") as typeof import("expo-video")) : null;
const fill = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const;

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
  return <View_ player={player} style={fill} contentFit="cover" nativeControls={false} />;
}

/** A feed video as the website plays it: only the one in the middle of the screen plays, silent until tapped, with no player controls. */
export function FeedVideo({ uri, poster, link, title, active }: { uri: string; poster?: string; link?: string; title: string; active: boolean }) {
  const [muted, setMuted] = useState(true);
  useEffect(() => {
    if (!active) setMuted(true);
  }, [active]);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={hasVideo ? `${title}. ${muted ? "Turn sound on" : "Turn sound off"}` : `${title}. Watch in the browser`}
      onPress={() => (hasVideo ? setMuted((m) => !m) : link ? WebBrowser.openBrowserAsync(link).catch(() => {}) : undefined)}
      className="overflow-hidden bg-card"
      style={{ aspectRatio: 16 / 9 }}
    >
      <Image source={poster} style={fill} contentFit="cover" transition={200} />
      {hasVideo && active ? <Playing uri={uri} muted={muted} /> : null}
      <View pointerEvents="none" className="absolute bottom-stack right-stack h-[32px] min-w-[32px] flex-row items-center justify-center gap-inline rounded-full bg-background/70 px-stack">
        <Icon sf={!hasVideo || !active ? "play.fill" : muted ? "speaker.slash.fill" : "speaker.wave.2.fill"} md={!hasVideo || !active ? "play_arrow" : muted ? "volume_off" : "volume_up"} size={14} />
        {!hasVideo ? <Text className="font-bodys text-[11px] text-foreground">Watch</Text> : null}
      </View>
    </Pressable>
  );
}
