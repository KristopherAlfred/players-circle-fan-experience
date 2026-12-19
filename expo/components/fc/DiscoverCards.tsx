import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Link, router } from "expo-router";
import type { ReactNode } from "react";
import { Text, View } from "react-native";
import { Pressable } from "@/components/fc/Press";

import { dayLabel, type FanEvent, img, type Restaurant, type Team } from "@/lib/content";
import { type Game, gameTimeET } from "@/lib/scores";
import { useSession } from "@/lib/session";
import { tone } from "@/lib/theme";
import { cn } from "@/lib/utils";

import { glass, Icon } from "./parts";
import { Tilt } from "./Tilt";

const fill = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const;
const when = (e: FanEvent) => (e.time && e.date ? `${dayLabel(e.date)} · ${e.time}` : dayLabel(e.date));

/** One featured slide: copy on the left, the logo inside a tilted glass tile on the right, as on the website. */
export function Slide({ pill, title, meta, cta, logo, photo, onPress, width }: { pill: string; title: string; meta: string; cta: ReactNode; logo?: string | null; photo?: string | null; onPress: () => void; width: number }) {
  const cut = title.lastIndexOf(" ");
  const split = cut > 0 && title.length <= 26;
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`${pill}. ${title}. ${meta}`} peek={{ title, tag: pill, lines: [meta], photo: img(photo ?? logo), logo: !photo }} onPress={onPress} style={{ width }}>
      <Tilt radius={26} lift={3}>
        <View className="h-[176px] overflow-hidden rounded-[26px] border border-foreground/25 bg-card">
          {photo ? <Image cachePolicy="memory-disk" source={img(photo)} style={[fill, { opacity: 0.48 }]} contentFit="cover" transition={200} /> : null}
          <LinearGradient colors={photo ? [tone.black, tone.shadeSoft, tone.clear] : [tone.shine, tone.none, tone.redWash]} locations={[0.1, 0.5, 1]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={fill} />
          <View className="absolute left-[14px] top-[13px] flex-row items-center gap-[6px] rounded-full border border-foreground/35 bg-foreground/10 px-[10px] py-[5px]" style={{ maxWidth: "58%" }}>
            <View className="h-[6px] w-[6px] rounded-full bg-primary" />
            <Text className="font-bodys text-[9px] uppercase leading-[12px] text-foreground" style={{ letterSpacing: 1.1 }} numberOfLines={1}>{pill}</Text>
          </View>
          <View className="absolute bottom-[14px] left-[16px] items-start gap-[5px]" style={{ width: "56%" }}>
            {split ? (
              <View>
                <Text className="font-headli text-[21px] leading-[23px] text-foreground/85" style={{ letterSpacing: -0.6 }} numberOfLines={1}>{title.slice(0, cut)}</Text>
                <Text className="font-headi text-[21px] leading-[23px] text-foreground" style={{ letterSpacing: -0.6 }} numberOfLines={1}>{title.slice(cut + 1)}</Text>
              </View>
            ) : (
              <Text className="font-headi text-[19px] leading-[21px] text-foreground" style={{ letterSpacing: -0.5 }} numberOfLines={3}>{title}</Text>
            )}
            <Text className="font-body text-[11px] leading-[14px] text-foreground/70" numberOfLines={2}>{meta}</Text>
            <View className="mt-[3px] h-[31px] flex-row items-center gap-[6px] overflow-hidden rounded-full border border-primary px-inset">
              <LinearGradient colors={[tone.redTop, tone.redDeep]} style={fill} />
              {cta}
            </View>
          </View>
          <View className="absolute right-[16px] top-[20px] h-[118px] w-[112px] items-center justify-center overflow-hidden rounded-[26px] border border-foreground/40 bg-card" style={{ transform: [{ perspective: 600 }, { rotateY: "-14deg" }, { rotateZ: "4deg" }] }}>
            <LinearGradient colors={[tone.rimBright, tone.none, tone.none, tone.rimSoft]} locations={[0, 0.3, 0.7, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={fill} />
            {logo ? <Image cachePolicy="memory-disk" source={img(logo)} style={{ width: 78, height: 78 }} contentFit="contain" transition={200} /> : photo ? <Image cachePolicy="memory-disk" source={img(photo)} style={fill} contentFit="cover" /> : <Icon sf="tv" md="tv" size={34} />}
          </View>
          <View className="absolute bottom-[14px] right-[14px] h-[30px] w-[30px] items-center justify-center rounded-full border border-foreground/35 bg-foreground/10">
            <Icon sf="arrow.right" size={14} />
          </View>
        </View>
      </Tilt>
    </Pressable>
  );
}
export const SlideCta = ({ sf, md, children }: { sf?: "person.2" | "checkmark"; md?: "group" | "check"; children: string }) => (
  <>
    {sf ? <Icon sf={sf} md={md} size={14} /> : null}
    <Text className="font-bodys text-[12px] text-foreground">{children}</Text>
  </>
);

/** A team's fan circle in the Circles Near You row. */
export function CircleTile({ team }: { team: Team }) {
  const joined = useSession().circles.includes(team.id);
  return (
    <Link href={`/team/${team.id}`} asChild>
      <Pressable accessibilityRole="link" accessibilityLabel={`${team.name} Fan Circle, ${team.place}${joined ? ", joined" : ""}`} peek={{ title: `${team.name} Fan Circle`, lines: [team.place, joined ? "You joined this circle on this phone." : "Open the circle to join and see its posts, schedule and events."], photo: img(team.logo), logo: true }}>
        <Tilt radius={20} max={7}>
          <View className={cn("h-[112px] w-[92px] items-center justify-center gap-[3px] rounded-[20px] px-stack", glass)}>
            <Image cachePolicy="memory-disk" source={img(team.logo)} style={{ width: 40, height: 40 }} contentFit="contain" transition={200} />
            <Text className="text-center font-bodys text-[11px] leading-[13px] text-foreground" numberOfLines={2}>{team.name}</Text>
            <View className="flex-row items-center gap-[3px]">
              <Icon sf={joined ? "checkmark" : "mappin"} md={joined ? "check" : "location_on"} size={9} />
              <Text className="font-body text-[9.5px] text-foreground/70" numberOfLines={1}>{joined ? "Joined" : team.place.split(",")[0]}</Text>
            </View>
          </View>
        </Tilt>
      </Pressable>
    </Link>
  );
}

/** An upcoming game from the live scores, opening tickets. */
export function GameCard({ game }: { game: Game }) {
  const name = (s: Game["home"]) => s.short ?? s.abbr;
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`${game.home.name} vs ${game.away.name}, ${gameTimeET(game.date)}. Find tickets`} peek={{ title: `${game.home.name} vs ${game.away.name}`, tag: game.league, lines: [gameTimeET(game.date), ...(game.venue ? [game.venue] : []), "Tickets are bought on SeatGeek."], action: "Find tickets" }} onPress={() => router.push("/tickets")}>
      <Tilt radius={20} max={6}>
        <View className={cn("h-[84px] w-[292px] flex-row items-center gap-item rounded-[20px] px-item", glass)}>
          <View className="flex-row items-center gap-[6px]">
            <Image cachePolicy="memory-disk" source={game.home.logo} style={{ width: 36, height: 36 }} contentFit="contain" />
            <Text className="font-bodys text-[9px] uppercase text-foreground/70">vs</Text>
            <Image cachePolicy="memory-disk" source={game.away.logo} style={{ width: 36, height: 36 }} contentFit="contain" />
          </View>
          <View className="flex-1 gap-[3px]">
            <Text className="font-bodys text-[12.5px] leading-[16px] text-foreground" numberOfLines={1}>{name(game.home)} vs {name(game.away)}</Text>
            <Text className="font-body text-[10px] text-foreground/70" numberOfLines={1}>{gameTimeET(game.date)}</Text>
            <Text className="font-body text-[10px] text-foreground/70" numberOfLines={1}>{game.venue ?? game.league}</Text>
          </View>
          <View className="h-[30px] w-[30px] items-center justify-center rounded-full border border-foreground/35 bg-foreground/10">
            <Icon sf="ticket" md="confirmation_number" size={14} />
          </View>
        </View>
      </Tilt>
    </Pressable>
  );
}

/** A sample watch party as a photo card: team logo tile, venue and date. Counts are illustrations, never bookings. */
export function PartyCard({ event, compact }: { event: FanEvent; compact?: boolean }) {
  const left = event.reserved != null && event.rsvps != null ? Math.max(0, event.reserved - event.rsvps) : null;
  return (
    <Link href={`/event/${event.id}`} asChild>
      <Pressable accessibilityRole="link" accessibilityLabel={`Sample watch party. ${event.title}, ${event.venue ?? event.city}, ${when(event)}`} peek={{ title: event.title, tag: "Sample watch party", lines: [event.venue ?? "Venue pending", `${when(event)} · ${event.city}`], photo: img(event.image) }} style={compact ? { width: 208 } : undefined}>
        <Tilt radius={24}>
          <View className="justify-between overflow-hidden rounded-[24px] border border-foreground/20 bg-card" style={{ height: compact ? 218 : 250 }}>
            <Image cachePolicy="memory-disk" source={img(event.image)} style={fill} contentFit="cover" transition={200} />
            <LinearGradient colors={[tone.shadeSoft, tone.clear, tone.shadeSoft, tone.shade]} locations={[0, 0.34, 0.56, 1]} style={fill} />
            <View className="flex-row items-start justify-between p-item">
              {event.logo ? (
                <View className="items-center justify-center rounded-[14px] border border-foreground/30 bg-foreground/20" style={{ width: compact ? 36 : 44, height: compact ? 36 : 44 }}>
                  <Image cachePolicy="memory-disk" source={img(event.logo)} style={{ width: compact ? 26 : 32, height: compact ? 26 : 32 }} contentFit="contain" />
                </View>
              ) : <View />}
              <View className="rounded-full border border-foreground/25 bg-background/50 px-[9px] py-[4px]">
                <Text className="font-bodys text-[8.5px] uppercase leading-[11px] text-foreground" style={{ letterSpacing: 0.9 }}>Watch party</Text>
              </View>
            </View>
            <View className="gap-[3px] px-[14px] pb-[13px]">
              {event.teams[0] ? <Text className="font-bodys text-[9.5px] uppercase text-red-300" style={{ letterSpacing: 0.6 }} numberOfLines={1}>{event.teams[0]}</Text> : null}
              <Text className={cn("pb-[3px] font-head text-foreground", compact ? "text-[15px] leading-[18px]" : "text-[18px] leading-[21px]")} numberOfLines={2}>{event.title}</Text>
              <View className="flex-row items-center gap-[6px]">
                <Icon sf="fork.knife" md="restaurant" size={11} />
                <Text className="flex-1 font-body text-[11.5px] text-foreground/85" numberOfLines={1}>{event.venue ?? "Venue pending"}</Text>
              </View>
              <View className="flex-row items-center gap-[6px]">
                <Icon sf="calendar" md="calendar_today" size={11} />
                <Text className="flex-1 font-body text-[11.5px] text-foreground/85" numberOfLines={1}>{when(event)}{compact ? "" : ` · ${event.city}`}</Text>
              </View>
              <Text className="pt-[4px] font-bodym text-[8.5px] uppercase text-foreground/60" style={{ letterSpacing: 0.9 }}>{compact || left === null ? "Sample" : `Sample · ${event.rsvps} going · ${left} left`}</Text>
            </View>
          </View>
        </Tilt>
      </Pressable>
    </Link>
  );
}

/** A sample restaurant tile: photo over its name. */
export function VenueTile({ place }: { place: Restaurant }) {
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`${place.name}. ${place.detail}. Sample`} peek={{ title: place.name, tag: "Sample", lines: [place.detail], photo: img(place.image) }} onPress={() => router.navigate({ pathname: "/discover", params: { show: "Where to Watch" } })}>
      <Tilt radius={18} max={7}>
        <View className={cn("w-[136px] overflow-hidden rounded-[18px]", glass)}>
          <Image cachePolicy="memory-disk" source={img(place.image)} style={{ width: 136, height: 82 }} contentFit="cover" transition={200} />
          <View className="gap-[3px] px-[10px] pb-[10px] pt-stack">
            <Text className="font-bodys text-[11.5px] text-foreground" numberOfLines={1}>{place.name}</Text>
            <Text className="font-body text-[9.5px] text-foreground/70" numberOfLines={1}>Sample · {place.detail}</Text>
          </View>
        </View>
      </Tilt>
    </Pressable>
  );
}

/** An event as a row: the day in a glass block, what and where, and its photo. */
export function EventRow({ event }: { event: FanEvent }) {
  const d = event.date ? new Date(`${event.date}T12:00:00Z`) : null;
  return (
    <Link href={`/event/${event.id}`} asChild>
      <Pressable accessibilityRole="link" accessibilityLabel={`Sample ${event.category}. ${event.title}, ${when(event)}, ${event.city}`} peek={{ title: event.title, tag: `Sample ${event.category}`, lines: [when(event), event.venue ? `${event.venue} · ${event.city}` : event.city], photo: img(event.image) }}>
        <Tilt radius={24} max={4}>
          <View className={cn("flex-row items-center gap-item rounded-[24px] p-[10px]", glass)}>
            <View className="h-[64px] w-[54px] items-center justify-center rounded-[20px] border border-foreground/20 bg-foreground/5">
              <Text className="font-headr text-[24px] leading-[27px] text-foreground">{d ? d.getUTCDate() : "—"}</Text>
              {d ? <Text className="font-bodym text-[10px] uppercase text-foreground/70" style={{ letterSpacing: 1 }}>{new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }).format(d)}</Text> : null}
            </View>
            <View className="flex-1 gap-[3px]">
              <Text className="font-bodym text-[9px] uppercase text-foreground/60" style={{ letterSpacing: 0.7 }} numberOfLines={1}>Sample · {event.category}</Text>
              <Text className="font-head text-[14.5px] leading-[18px] text-foreground" numberOfLines={2}>{event.title}</Text>
              <View className="flex-row items-center gap-inline">
                <Icon sf="mappin" md="location_on" size={10} />
                <Text className="flex-1 font-body text-[11px] text-foreground/70" numberOfLines={1}>{event.city}{event.time ? ` · ${event.time}` : ""}</Text>
              </View>
            </View>
            <Image cachePolicy="memory-disk" source={img(event.image)} style={{ width: 74, height: 64, borderRadius: 20 }} contentFit="cover" transition={200} />
          </View>
        </Tilt>
      </Pressable>
    </Link>
  );
}

/** A glass link row, as in the website's More list. */
export function LinkRow({ label, sf, md, onPress }: { label: string; sf: Parameters<typeof Icon>[0]["sf"]; md?: Parameters<typeof Icon>[0]["md"]; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="link" onPress={onPress} className={cn("min-h-[52px] flex-row items-center gap-item rounded-[18px] px-item active:opacity-70", glass)}>
      <View className="h-[32px] w-[32px] items-center justify-center rounded-full border border-foreground/25 bg-foreground/10">
        <Icon sf={sf} md={md} size={15} />
      </View>
      <Text className="flex-1 font-bodys text-[13px] text-foreground">{label}</Text>
      <Icon sf="arrow.right" size={14} />
    </Pressable>
  );
}
