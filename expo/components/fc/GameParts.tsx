import { useIsFocused } from "expo-router";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { type ReactNode, useEffect, useState } from "react";
import { Text, View } from "react-native";
import { Pressable } from "@/components/fc/Press";

import { type GameDetail, isLeague, loadGame } from "@/lib/scores";
import { tone } from "@/lib/theme";

import { Icon } from "./parts";
import { Tilt } from "./Tilt";

type Sf = Parameters<typeof Icon>[0]["sf"];
type Md = Parameters<typeof Icon>[0]["md"];
const fill = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const;

/** One game from the scores feed. `every` re-reads it while the screen is in front (the website's 30 seconds). */
export function useGame(league: string, eventId: string, highlights: number, every?: number) {
  const focused = useIsFocused();
  const [data, setData] = useState<GameDetail | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const valid = isLeague(league);
  useEffect(() => {
    if (!valid || !focused) return;
    let on = true;
    const run = () =>
      loadGame(league, eventId, highlights)
        .then((d) => {
          if (!on) return;
          setData(d);
          setFailed(false);
        })
        .catch(() => {
          if (on) setFailed(true);
        });
    run();
    const t = every ? setInterval(run, every) : null;
    return () => {
      on = false;
      if (t) clearInterval(t);
    };
  }, [league, eventId, valid, focused, highlights, every, attempt]);
  return { data, failed: !valid || (failed && !data), valid, retry: () => { setFailed(false); setAttempt((n) => n + 1); } };
}

/** The glass message the game pages show in place of a game. */
export function GameNotice({ children, onRetry }: { children: string; onRetry?: () => void }) {
  return (
    <View className="gap-item rounded-[26px] border border-foreground/15 bg-foreground/5 p-inset">
      <Text className="font-body text-[12px] leading-[17px] text-foreground/80">{children}</Text>
      {onRetry ? (
        <Pressable accessibilityRole="button" onPress={onRetry} className="min-h-[44px] items-center justify-center self-start rounded-full border border-foreground/15 bg-foreground/5 px-margin active:opacity-70">
          <Text className="font-bodys text-[12px] text-foreground">Try again</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Loading shape of a game page: the score board and two blocks. */
export function GameSkeleton() {
  return (
    <View accessibilityLabel="Loading game" className="gap-item">
      <View className="h-[190px] rounded-[26px] bg-muted" />
      <View className="h-[64px] rounded-[22px] bg-muted" />
      <View className="h-[125px] rounded-[18px] bg-muted" />
    </View>
  );
}

/** The website's red glass call-to-action row. */
export function GameCta({ sf, md, title, note, onPress }: { sf: Sf; md?: Md; title: string; note: string; onPress: () => void }) {
  return (
    <Tilt radius={22} max={5}>
      <Pressable accessibilityRole="link" accessibilityLabel={`${title}. ${note}`} onPress={onPress} className="min-h-[64px] flex-row items-center gap-item overflow-hidden rounded-[22px] border border-foreground/20 px-inset py-[14px] active:opacity-80">
        <LinearGradient colors={[tone.redGlass, tone.shine]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={fill} />
        <Icon sf={sf} md={md} size={18} />
        <View className="flex-1">
          <Text className="font-bodys text-[14px] leading-[18px] text-foreground">{title}</Text>
          <Text className="font-body text-[11px] leading-[15px] text-foreground/70">{note}</Text>
        </View>
        <Icon sf="chevron.right" md="chevron_right" size={16} />
      </Pressable>
    </Tilt>
  );
}

/** A glass row with a picture, two lines and a chevron: a watch party or a team circle. */
export function GameRowLink({ image, logo, title, note, onPress }: { image?: string; logo?: boolean; title: string; note: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`${title}. ${note}`} onPress={onPress} className="min-h-[68px] flex-row items-center gap-[11px] rounded-[20px] border border-foreground/15 bg-foreground/5 py-stack pl-stack pr-item active:opacity-70">
      <View className="h-[52px] w-[52px] items-center justify-center overflow-hidden rounded-[14px] bg-foreground/10">
        <Image cachePolicy="memory-disk" source={image} style={logo ? { width: 40, height: 40 } : fill} contentFit={logo ? "contain" : "cover"} />
      </View>
      <View className="flex-1">
        <Text className="font-bodys text-[13px] leading-[17px] text-foreground" numberOfLines={1}>{title}</Text>
        <Text className="font-body text-[10px] leading-[14px] text-foreground/60" numberOfLines={1}>{note}</Text>
      </View>
      <Icon sf="chevron.right" md="chevron_right" size={16} />
    </Pressable>
  );
}

/** A section heading with its icon, as on the website's game page. */
export function GameHeading({ sf, md, children }: { sf: Sf; md?: Md; children: ReactNode }) {
  return (
    <View className="flex-row items-center gap-[6px] pt-[6px]">
      <Icon sf={sf} md={md} size={16} />
      <Text accessibilityRole="header" className="flex-1 font-headb text-[17px] leading-[22px] text-foreground">{children}</Text>
    </View>
  );
}
