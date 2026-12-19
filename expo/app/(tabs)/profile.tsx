import { Dark } from "@/components/fc/Dark";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Link, router } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { Pressable } from "@/components/fc/Press";
import { go } from "@/lib/go";

import { EventCard, glass, Icon, Logo, Screen, SectionTitle, useTabPadding } from "@/components/fc/parts";
import { Tilt } from "@/components/fc/Tilt";
import { eventById, FAN, img, teamById } from "@/lib/content";
import { readable } from "@/lib/layout";
import { type Look, setLook, useLook } from "@/lib/appearance";
import { useSession } from "@/lib/session";
import { tone, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

const fill = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const;

function Start({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className={cn("min-h-[44px] items-center justify-center self-start rounded-full px-margin active:opacity-70", glass)}>
      <Text className="font-bodys text-[14px] text-foreground">{label}</Text>
    </Pressable>
  );
}
function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View className="flex-1">
      <Tilt radius={20} max={6}>
        <View accessible accessibilityLabel={`${value} ${label}`} className={cn("h-[70px] items-center justify-center rounded-[20px]", glass)}>
          <Text className="font-headr text-[24px] leading-[30px] text-foreground">{value}</Text>
          <Text className="font-bodys text-[9px] uppercase text-foreground/70" style={{ letterSpacing: 0.8 }}>{label}</Text>
        </View>
      </Tilt>
    </View>
  );
}

const LOOKS: { key: Look; label: string; sf: "moon.fill" | "sun.max.fill"; md: "dark_mode" | "light_mode" }[] = [
  { key: "dark", label: "Dark", sf: "moon.fill", md: "dark_mode" },
  { key: "light", label: "Light", sf: "sun.max.fill", md: "light_mode" },
];
/** The fan's choice of look, kept on this phone. */
function Appearance() {
  const look = useLook();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Appearance" className={cn("mx-inset flex-row gap-inline rounded-full p-inline", glass)}>
      {LOOKS.map((l) => {
        const on = look === l.key;
        return (
          <Pressable key={l.key} dark={on} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={`${l.label} look`} onPress={() => setLook(l.key)} className={cn("min-h-[44px] flex-1 flex-row items-center justify-center gap-stack rounded-full active:opacity-70", on ? "bg-primary" : "")}>
            <Icon sf={l.sf} md={l.md} size={15} />
            <Text className="font-bodys text-[13px] text-foreground">{l.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** A shortcut tile as on the website's profile: red badge, name, one line on what it holds. */
function Shortcut({ label, note, sf, md, href }: { label: string; note: string; sf: Parameters<typeof Icon>[0]["sf"]; md?: Parameters<typeof Icon>[0]["md"]; href: "/my-deals" | "/calendar" | "/players" }) {
  const c = useThemeColors();
  return (
    <Link href={href} asChild>
      <Pressable accessibilityRole="link" accessibilityLabel={`${label}. ${note}`} className="active:opacity-80">
        <Tilt radius={22} max={6}>
          <View className={cn("min-h-[112px] gap-stack rounded-[22px] p-inset", glass)}>
            <View className="flex-row items-start justify-between">
              <Dark className="h-[34px] w-[34px] items-center justify-center overflow-hidden rounded-full">
                <LinearGradient colors={[tone.redTop, tone.redDeep]} style={fill} />
                <Icon sf={sf} md={md} size={16} />
              </Dark>
              <Icon sf="arrow.up.right" md="north_east" size={12} color={c.mutedForeground} />
            </View>
            <View>
              <Text className="font-head text-[14px] leading-[19px] text-foreground">{label}</Text>
              <Text className="font-body text-[11.5px] leading-[16px] text-foreground/70">{note}</Text>
            </View>
          </View>
        </Tilt>
      </Pressable>
    </Link>
  );
}

export default function ProfileScreen() {
  const pad = useTabPadding();
  const { going, circles, wallet } = useSession();
  const events = going.map(eventById).filter((e) => e !== undefined);
  const teams = circles.map(teamById).filter((t) => t !== undefined);

  return (
    <Screen>
      <ScrollView className="flex-1" contentContainerStyle={[pad, readable]}>
        <View className="mx-inset">
        <Tilt radius={30} max={7}>
        <Dark className="h-[270px] overflow-hidden rounded-[30px] border-2 border-edge-40 bg-card">
          <Image cachePolicy="memory-disk" source={img(FAN.cover)} style={fill} contentFit="cover" transition={200} />
          <LinearGradient colors={[tone.none, tone.shade]} locations={[0.4, 1]} style={fill} />
          <View pointerEvents="none" className="rounded-[24px] border border-edge-25" style={{ position: "absolute", top: 5, left: 5, right: 5, bottom: 5 }} />
          <View className="flex-1 flex-row items-end gap-item p-inset">
            <View className="h-[76px] w-[76px] items-center justify-center rounded-full border-2 border-primary">
              <Image cachePolicy="memory-disk" source={img(FAN.avatar)} style={{ width: 66, height: 66, borderRadius: 33 }} contentFit="cover" transition={200} accessibilityLabel={FAN.name} />
            </View>
            <View className="flex-1 pb-stack">
              <Text accessibilityRole="header" className="font-headi text-[22px] leading-[28px] text-foreground">{FAN.name}</Text>
              <Text className="font-body text-[12px] text-foreground/80">@{FAN.handle}</Text>
            </View>
          </View>
        </Dark>
        </Tilt>
        </View>

        <View className="flex-row gap-stack px-inset pt-inset">
          <Stat value={events.length} label="Events" />
          <Stat value={teams.length} label="Circles" />
          <Stat value={FAN.teams.length} label="Teams" />
        </View>
        <Text className="px-inset pt-inset font-body text-[14px] leading-[20px] text-foreground">{FAN.bio}</Text>
        <Text className="px-inset pt-stack font-body text-[11px] leading-[16px] text-muted-foreground">Sample profile. Your own arrives when FanCircle accounts are connected.</Text>

        <View className="gap-stack px-inset pt-inset">
          <Shortcut label="My Events" note="Reservations and RSVPs" sf="calendar" md="calendar_month" href="/calendar" />
          <Shortcut label="My Deals & Rewards" note={wallet.length ? `${wallet.length} saved · demo deals` : "Saved deals and coupons · demo"} sf="tag" md="sell" href="/my-deals" />
          <Shortcut label="Membership" note="Players Circle · not signed in" sf="crown" md="crown" href="/players" />
        </View>

        <View className="pt-group">
          <SectionTitle note="Choose how FanCircle looks on this phone.">Appearance</SectionTitle>
          <Appearance />
        </View>

        <View className="pt-group">
          <SectionTitle>My Events</SectionTitle>
          <View className="gap-item px-inset">
            {events.length ? events.map((e) => <EventCard key={e.id} event={e} />) : (
              <>
                <Text className="font-body text-[14px] leading-[20px] text-muted-foreground">Events you say you're going to appear here.</Text>
                <Start label="Find an event" onPress={go("/discover")} />
              </>
            )}
          </View>
        </View>

        <View className="pt-group">
          <SectionTitle>My Circles</SectionTitle>
          <View className="gap-stack px-inset">
            {teams.length ? teams.map((t) => (
              <Link key={t.id} href={`/team/${t.id}`} asChild>
                <Pressable accessibilityRole="link" accessibilityLabel={`${t.name}, ${t.place}`} className={cn("min-h-[64px] flex-row items-center gap-item rounded-[22px] p-stack active:opacity-70", glass)}>
                  <Logo uri={t.logo} size={48} square />
                  <View className="flex-1">
                    <Text className="font-head text-[14px] leading-[20px] text-foreground">{t.name}</Text>
                    <Text className="font-body text-[11px] text-foreground/70">{t.place}</Text>
                  </View>
                </Pressable>
              </Link>
            )) : (
              <>
                <Text className="font-body text-[14px] leading-[20px] text-muted-foreground">Circles you join appear here.</Text>
                <Start label="Join a circle" onPress={go("/circles")} />
              </>
            )}
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}
