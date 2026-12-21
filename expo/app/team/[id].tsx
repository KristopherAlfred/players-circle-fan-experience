import { useParams } from "@/lib/params";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState } from "react";
import { ScrollView, Share, Text, View } from "react-native";
import { Pressable } from "@/components/fc/Press";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EventCard, glass, Icon, Screen, scrim } from "@/components/fc/parts";
import { LiveGameCard } from "@/components/fc/LiveField";
import { EmptyState } from "@/components/native";
import { useToast } from "@/components/ui/Toast";
import { ZoomTarget } from "@/components/ui/ZoomLink";
import { eventsForTeam, img, teamById } from "@/lib/content";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { useEntrance } from "@/lib/motion";
import { type Game, loadScores } from "@/lib/scores";
import { useSession } from "@/lib/session";
import { space } from "@/lib/theme";
import { cn } from "@/lib/utils";

const fill = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const;

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View accessible accessibilityLabel={`${label}: ${value === "—" ? "pending" : value}`} className={cn("flex-1 items-center gap-inline rounded-control py-item", glass)}>
      <Text className="font-headb text-[17px] text-foreground">{value}</Text>
      <Text className="font-bodym text-[8px] uppercase text-muted-foreground" style={{ letterSpacing: 1 }}>{label}</Text>
    </View>
  );
}

export default function TeamScreen() {
  const { id } = useParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const enter = useEntrance("team");
  const { circles, toggleCircle } = useSession();
  const team = teamById(String(id));
  // The team's game from the shared scores read, shown as a live field while it is being played.
  const [games, setGames] = useState<Game[]>([]);
  useEffect(() => {
    let on = true;
    loadScores().then((g) => on && setGames(g)).catch(() => {});
    return () => {
      on = false;
    };
  }, []);
  const name = team?.name.toLowerCase();
  const live = name ? games.find((g) => g.state === "in" && [g.home, g.away].some((t) => t.name.toLowerCase() === name)) : undefined;

  if (!team) {
    return (
      <Screen back>
        <ZoomTarget style={{ flex: 1 }}>
          <EmptyState title="This team isn't available" description="Go back to Circles to find another." />
        </ZoomTarget>
      </Screen>
    );
  }
  const events = eventsForTeam(team.name);
  const following = circles.includes(team.id);

  return (
    <Screen back>
      <ScrollView className="flex-1" contentInsetAdjustmentBehavior="never" contentContainerStyle={{ paddingBottom: insets.bottom + space.pause }}>
        <ZoomTarget style={{ height: 260 }}>
          <Image cachePolicy="memory-disk" source={img(team.cover)} style={fill} contentFit="cover" transition={200} />
          <LinearGradient colors={scrim} locations={[0.3, 0.7, 1]} style={fill} />
        </ZoomTarget>

        <Animated.View entering={enter(0)}>
        <View className="-mt-pause px-inset" style={readable}>
          <View className={cn("gap-item rounded-[28px] bg-background/85 p-inset", "border border-edge-15")}>
            <View className="flex-row items-center gap-item">
              <View className="h-[84px] w-[84px] items-center justify-center rounded-full border-2 border-primary bg-white">
                <Image cachePolicy="memory-disk" source={img(team.logo)} style={{ width: 58, height: 58 }} contentFit="contain" transition={200} accessibilityLabel={`${team.name} logo`} />
              </View>
              <View className="flex-1 flex-row gap-stack">
                <Stat value={String(events.length)} label="Events" />
                {/* Follower totals come from accounts, which aren't connected: shown pending, never invented. */}
                <Stat value="—" label="Followers" />
              </View>
            </View>
            <Text className="pt-stack font-bodys text-[9px] uppercase text-primary" style={{ letterSpacing: 1.6 }}>{team.league} · FanCircle team space</Text>
            <Text accessibilityRole="header" className="font-headb text-[26px] leading-[31px] text-foreground">{team.name}</Text>
            <View className="flex-row items-center gap-inline">
              <Icon sf="mappin" size={14} />
              <Text className="flex-1 font-body text-[12px] text-foreground/80">{team.venue ? `${team.venue} · ${team.place}` : team.place}</Text>
            </View>
            <View className="flex-row gap-stack pt-stack">
              <Pressable dark={!following}
                accessibilityRole="button"
                accessibilityLabel={following ? `Unfollow ${team.name}` : `Follow ${team.name}`}
                onPress={() => {
                  tick();
                  toggleCircle(team.id);
                  toast.show({ message: following ? `Unfollowed ${team.name}` : `Following ${team.name}`, action: { label: "Undo", onPress: () => toggleCircle(team.id) } });
                }}
                className={cn("min-h-[44px] flex-1 flex-row items-center justify-center gap-stack rounded-full active:opacity-70", following ? glass : "bg-primary")}
              >
                <Icon sf={following ? "checkmark" : "plus"} size={16} />
                <Text className="font-bodys text-[14px] text-foreground">{following ? "Following" : "Follow"}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Share ${team.name}`}
                onPress={() => Share.share({ message: `${team.name} on FanCircle: https://fancircle.playerstv.com/teams/${team.id}` }).catch(() => {})}
                className={cn("min-h-[44px] flex-1 flex-row items-center justify-center gap-stack rounded-full active:opacity-70", glass)}
              >
                <Icon sf="square.and.arrow.up" size={16} />
                <Text className="font-bodys text-[14px] text-foreground">Share</Text>
              </Pressable>
            </View>
            <Text className="font-body text-[11px] leading-[16px] text-muted-foreground">
              Fan community space, not an official team account. Following also joins the team's main Fan Circle on this phone only.
            </Text>
          </View>
        </View>
        </Animated.View>

        {live ? (
          <View className="gap-item px-inset pt-group" style={readable}>
            <Text accessibilityRole="header" className="font-head text-[17px] text-foreground">Live now</Text>
            <LiveGameCard game={live} />
          </View>
        ) : null}

        <Animated.View entering={enter(1)}>
        <View className="gap-item px-inset pt-group" style={readable}>
          <Text accessibilityRole="header" className="font-head text-[17px] text-foreground">Events</Text>
          {events.length ? events.map((e) => <EventCard key={e.id} event={e} />) : (
            <View className={cn("rounded-card p-inset", glass)}>
              <Text className="font-body text-[13px] leading-[18px] text-muted-foreground">No fan events for {team.name} yet.</Text>
            </View>
          )}
        </View>
        </Animated.View>
      </ScrollView>
    </Screen>
  );
}
