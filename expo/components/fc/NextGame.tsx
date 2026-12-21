import { Dark } from "./Dark";
import { cn } from "@/lib/utils";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { type ElementType, type ReactNode, useState } from "react";
import { type LayoutChangeEvent, Text, View } from "react-native";
import { Pressable } from "@/components/fc/Press";
import { go } from "@/lib/go";

import { EVENTS, HOME, img, TEAMS } from "@/lib/content";
import { type Game, gameTimeET, playoffRound } from "@/lib/scores";
import { tone } from "@/lib/theme";

import { Icon } from "./parts";
import { Tilt } from "./Tilt";

const fill = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const;
const F = HOME.featured;
export const isFeatured = (g: Game) => g.league === F.league && g.eventId === F.eventId;

/** Circles and sample watch parties for the two teams. Fans going stays a dash until accounts are connected. */
export function matchupCounts(names: string[]) {
  const teams = TEAMS.filter((t) => names.some((n) => n.toLowerCase() === t.name.toLowerCase()));
  const known = teams.map((t) => t.name);
  return { circles: teams.length, watchParties: EVENTS.filter((e) => e.isWatchParty && e.teams.some((t) => known.includes(t))).length };
}
const label = (side: Game["home"]) => side.short ?? side.name;

function Stats({ names, big }: { names: string[]; /** The plain matchup card draws everything a quarter larger. */ big?: boolean }) {
  const counts = matchupCounts(names);
  const cells: { sf: "person.2" | "square.stack.3d.up" | "wineglass"; md: "group" | "layers" | "local_bar"; value: string; text: string }[] = [
    { sf: "person.2", md: "group", value: "—", text: "Fans Going" },
    { sf: "square.stack.3d.up", md: "layers", value: String(counts.circles), text: "Circles" },
    { sf: "wineglass", md: "local_bar", value: String(counts.watchParties), text: "Watch Parties" },
  ];
  return (
    <View className="flex-row gap-stack">
      {cells.map((cell) => (
        <View key={cell.text} accessible accessibilityLabel={`${cell.text}: ${cell.value === "—" ? "shown once fan accounts are connected" : cell.value}`} className={cn("flex-1 flex-row items-center gap-stack border border-edge-20 bg-pane-5", big ? "min-h-[42px] rounded-[13px] pl-[10px] pr-[5px]" : "min-h-[30px] rounded-[10px] pl-item pr-[6px]")}>
          <Icon sf={cell.sf} md={cell.md} size={big ? 17 : 14} />
          <View className="flex-1">
            <Text className={cn("font-bodys text-foreground", big ? "text-[13.5px] leading-[16px]" : "text-[10.4px] leading-[12px]")}>{cell.value}</Text>
            <Text className={cn("font-body text-foreground/80", big ? "text-[10.2px] leading-[13px]" : "text-[8.3px] leading-[10px]")} numberOfLines={1}>{cell.text}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

function Actions({ big }: { big?: boolean }) {
  const box = big ? "h-[46px] rounded-[17px]" : "h-[33px] rounded-[14px]";
  const words = cn("font-bodys text-foreground", big ? "text-[13.2px]" : "text-[10.4px]");
  return (
    <View className="flex-row gap-[9px]">
      <Pressable accessibilityRole="button" accessibilityLabel="Buy Tickets" onPress={go("/tickets")} className="min-h-[44px] flex-1 justify-center active:opacity-80">
        <View className={cn("flex-row items-center justify-center gap-stack overflow-hidden border border-primary", box)}>
          <LinearGradient colors={[tone.redTop, tone.redDeep]} style={fill} />
          <Icon sf="ticket" md="confirmation_number" size={big ? 18 : 14} />
          <Text className={words}>Buy Tickets</Text>
        </View>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Go With My Circle" onPress={go("/circles")} className="min-h-[44px] flex-1 justify-center active:opacity-80">
        <View className={cn("flex-row items-center justify-center gap-stack border border-edge-35 bg-pane-10", box)}>
          <Icon sf="person.2" md="group" size={big ? 18 : 14} />
          <Text className={words}>Go With My Circle</Text>
        </View>
      </Pressable>
    </View>
  );
}

/** The glass body both matchup cards share: a lit gradient rim with no straight top edge, team light at the two sides. */
function Body({ left, right, leftRim, rightRim, under, children }: { left: string; right: string; leftRim: string; rightRim: string; /** Artwork inside the glass, below its team light. */ under?: ReactNode; children: ReactNode }) {
  return (
    <>
      <LinearGradient colors={[leftRim, tone.silver, tone.silver, rightRim]} locations={[0, 0.44, 0.56, 1]} start={{ x: 0, y: 0.4 }} end={{ x: 1, y: 0.6 }} style={[fill, { borderRadius: 24 }]} />
      <View style={{ position: "absolute", top: 1.5, left: 1.5, right: 1.5, bottom: 1.5, borderRadius: 22.5, overflow: "hidden", backgroundColor: tone.night }}>
        {under}
        <LinearGradient colors={[left, tone.clear, tone.clear, right]} locations={[0, 0.34, 0.64, 1]} start={{ x: 0, y: 0.4 }} end={{ x: 1, y: 0.6 }} style={fill} />
        <LinearGradient colors={[tone.shine, tone.none, tone.none]} locations={[0, 0.4, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={fill} />
      </View>
      {children}
    </>
  );
}

/**
 * The website's Miami vs Texas Tech card: the players stand in front of the glass, heads above its edge,
 * the playoff mark between the teams and each team's logo beside its name.
 */
export function FeaturedGame({ game, footer, link = true }: { game: Game; /** Replaces the Home stats and buttons, as the tickets page does. */ footer?: ReactNode; /** False where the card already sits on the tickets page. */ link?: boolean }) {
  const [w, setW] = useState(0);
  // The artwork is one picture; the card edge always meets the same row of it, whatever the card width.
  const artH = (w * 941) / 1672;
  const above = artH * 0.3252;
  const popH = (w * 352) / 1672;
  const round = playoffRound(game.note);
  // On the tickets page the card is not a link, so its own buttons stay the only controls.
  const Frame: ElementType = link ? Pressable : View;
  return (
    <Dark className="mx-[13px]" style={{ marginTop: above + 8 }}>
      <Tilt radius={24} max={8} lift={6} rim={false}>
        <Frame {...(link ? { accessibilityRole: "button" as const, accessibilityLabel: "View Miami vs Texas Tech tickets", onPress: go("/tickets") } : {})} onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)}>
          <Body
            left={tone.homeWash}
            right={tone.awayWash}
            leftRim={tone.homeRim}
            rightRim={tone.awayRim}
            under={
              w > 0 ? (
                <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, height: artH - above }}>
                  <Image cachePolicy="memory-disk" source={img(F.art)} style={{ position: "absolute", top: -above - 1.5, left: -1.5, width: w, height: artH }} contentFit="fill" accessibilityLabel="Miami Hurricanes and Texas Tech Red Raiders players" />
                  <LinearGradient colors={[tone.clear, tone.veil, tone.night]} locations={[0.42, 0.86, 1]} style={fill} />
                </View>
              ) : undefined
            }
          >
            {w > 0 ? (
              <>
                {/* No rim across the players: the straight top edge is covered between the corners, and the heads stand above it. */}
                <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 24, right: 24, height: 1.5, backgroundColor: tone.night }} />
                <View pointerEvents="none" style={{ position: "absolute", top: -popH * 0.8693, left: 0, width: w, height: popH * 0.97, overflow: "hidden" }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                  <Image cachePolicy="memory-disk" source={img(F.heads)} style={{ width: w, height: popH }} contentFit="fill" />
                </View>
              </>
            ) : null}
            <View className="px-[10px] pb-[13px]" style={{ paddingTop: Math.max(0, artH - above - 58) }}>
              <View className="items-center">
                <Image cachePolicy="memory-disk" source={img(F.playoff)} style={{ width: 46, height: 46, borderRadius: 23, borderWidth: 1, borderColor: tone.rimBright }} contentFit="cover" accessibilityLabel="College Football Playoff" />
                <View className="mt-[9px] rounded-full border border-edge-30 bg-background/70 px-[9px] py-[2px]">
                  <Text className="font-bodys text-[8.4px] leading-[12px] text-foreground">{round ? `College Football Playoff · ${round}` : game.league}</Text>
                </View>
                <View className="flex-row items-center justify-center gap-stack pb-[7px] pt-[11px]" accessible accessibilityRole="header" accessibilityLabel={`${label(game.home)} vs ${label(game.away)}`}>
                  <Image cachePolicy="memory-disk" source={img(F.homeMark)} style={{ width: 28, height: 28 }} contentFit="contain" />
                  <Text className="font-head text-[16px] leading-[20px] text-foreground" style={{ letterSpacing: -0.4 }}>{label(game.home)}</Text>
                  <Text className="font-bodym text-[10px] text-foreground/80" style={{ letterSpacing: 0.8 }}>vs</Text>
                  <Text className="font-head text-[16px] leading-[20px] text-foreground" style={{ letterSpacing: -0.4 }}>{label(game.away)}</Text>
                  <Image cachePolicy="memory-disk" source={img(F.awayMark)} style={{ width: 28, height: 28 }} contentFit="contain" />
                </View>
                <Text className="font-body text-[10.4px] leading-[15px] text-foreground/80">{gameTimeET(game.date)}</Text>
                {game.venue ? (
                  <View className="flex-row items-center gap-inline">
                    <Icon sf="mappin" md="location_on" size={11} />
                    <Text className="font-body text-[10px] leading-[15px] text-foreground/80">{game.venue}</Text>
                  </View>
                ) : null}
              </View>
              {footer ?? (
                <>
                  <View className="mt-[9px] px-[2px]"><Stats names={[game.home.name, game.away.name]} /></View>
                  <View className="mt-[6px]"><Actions /></View>
                </>
              )}
            </View>
          </Body>
        </Frame>
      </Tilt>
    </Dark>
  );
}

/** Any other next game, as the website draws it: a lit logo disc for each team around the matchup. */
export function NextGame({ game, footer }: { game: Game; footer?: ReactNode }) {
  const nick = (side: Game["home"]) => (side.name.split(" ").length > 1 ? side.name.split(" ").slice(-1)[0] : side.name);
  const disc = (side: Game["home"]) => (
    <View className="h-[84px] w-[84px] items-center justify-center rounded-full border border-edge-40 bg-pane-10">
      <Image cachePolicy="memory-disk" source={side.logo} style={{ width: 58, height: 58 }} contentFit="contain" />
    </View>
  );
  return (
    <Dark className="mx-[13px]">
      <Tilt radius={24} lift={4}>
        <View>
          <Body left={tone.blueWash} right={tone.violetWash} leftRim={tone.blueRim} rightRim={tone.violetRim}>
            <View className="px-[13px] pb-[16px] pt-[18px]">
              <View className="flex-row items-center gap-[6px] px-[7px]">
                {disc(game.home)}
                <View className="flex-1 items-center">
                  <View className="rounded-full border border-edge-30 bg-pane-10 px-[11px] py-[3px]">
                    <Text className="font-bodys text-[10.5px] leading-[14px] text-foreground">{game.league}</Text>
                  </View>
                  <Text accessibilityRole="header" className="pb-[3px] pt-[6px] text-center font-head text-[19px] leading-[23px] text-foreground">{nick(game.home)} vs {nick(game.away)}</Text>
                  <Text className="text-center font-body text-[12.4px] leading-[18px] text-foreground/80">{gameTimeET(game.date)}</Text>
                  {game.venue ? <Text className="text-center font-body text-[11.6px] leading-[17px] text-foreground/80" numberOfLines={1}>{game.venue}</Text> : null}
                </View>
                {disc(game.away)}
              </View>
              {footer ?? (
                <>
                  <View className="mt-[14px] px-[2px]"><Stats big names={[game.home.name, game.away.name]} /></View>
                  <View className="mt-[11px]"><Actions big /></View>
                </>
              )}
            </View>
          </Body>
        </View>
      </Tilt>
    </Dark>
  );
}
