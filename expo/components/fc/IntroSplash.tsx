import { requireOptionalNativeModule } from "expo";
import { useEffect, useRef, useState } from "react";
import { Platform, View } from "react-native";
import Animated, { FadeOut } from "react-native-reanimated";

import { HOME, img } from "@/lib/content";
import { useReduceMotion } from "@/lib/motion";
import { tone } from "@/lib/theme";
import { warmHome } from "@/lib/warm";

// The video part is newer than some installed copies of the app: those open straight to Home.
const hasVideo = Platform.OS === "web" || requireOptionalNativeModule("ExpoVideo") != null;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const video = hasVideo ? (require("expo-video") as typeof import("expo-video")) : null;
const fill = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const;
// A browser sizes a video by its own shape unless told both sides, which left a band under the film.
const whole = { position: "absolute", top: 0, left: 0, width: "100%", height: "100%" } as const;
const START_MS = 15000;
const STALL_MS = 5000;
// Once per opening of the app, never again on moving between screens.
let played = false;

function Film({ onDone }: { onDone: () => void }) {
  const done = useRef(onDone);
  done.current = onDone;
  const player = video!.useVideoPlayer(img(HOME.intro)!, (p) => {
    p.loop = false;
    p.timeUpdateEventInterval = 0.5;
  });
  useEffect(() => {
    const finish = () => done.current();
    // The intro never holds the app: it ends when the film does, on an error, or when it fails to start or stalls.
    let watchdog = setTimeout(finish, START_MS);
    const kick = () => {
      clearTimeout(watchdog);
      watchdog = setTimeout(finish, STALL_MS);
    };
    const start = () => {
      try {
        player.play();
      } catch {
        finish();
      }
    };
    const subs = [
      player.addListener("playToEnd", finish),
      player.addListener("timeUpdate", kick),
      player.addListener("statusChange", ({ status }) => {
        if (status === "error") finish();
        if (status === "readyToPlay") start();
      }),
    ];
    start();
    // A browser refuses sound before a tap: the film then plays silent rather than not at all.
    const silent = setTimeout(() => {
      if (!player.playing) {
        player.muted = true;
        start();
      }
    }, 1200);
    return () => {
      clearTimeout(watchdog);
      clearTimeout(silent);
      subs.forEach((s) => s.remove());
    };
  }, [player]);
  const Film_ = video!.VideoView;
  return <Film_ player={player} style={whole} contentFit="cover" nativeControls={false} allowsPictureInPicture={false} />;
}

/** The FanCircle intro film, filling the whole screen as the app opens (its centred logo stays inside the crop) and gone when it ends. Skipped under Reduce Motion. */
export function IntroSplash() {
  const reduceMotion = useReduceMotion();
  const [show, setShow] = useState(() => hasVideo && !played && !!HOME.intro);
  useEffect(() => {
    if (show) played = true;
  }, [show]);
  useEffect(warmHome, []);
  if (!show || reduceMotion) return null;
  return (
    <Animated.View exiting={FadeOut.duration(350)} style={fill} accessible accessibilityLabel="FanCircle intro" accessibilityViewIsModal>
      {/* The colour sits on a plain view: an animated one drops its styling on the phone. */}
      <View style={[fill, { backgroundColor: tone.pitch }]}><Film onDone={() => setShow(false)} /></View>
    </Animated.View>
  );
}
