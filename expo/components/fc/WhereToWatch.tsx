import { Dark } from "./Dark";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Link, router } from "expo-router";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import { Linking, ScrollView, Text, View } from "react-native";
import { Pressable } from "@/components/fc/Press";
import { go } from "@/lib/go";

import { dayLabel, EVENTS, FAN, type FanEvent, img, RESTAURANTS, type Restaurant, teamsIn, upcoming } from "@/lib/content";
import { type Offer, offersOn, offerState, today } from "@/lib/deals";
import { type Game, gameTimeET, loadScores, matchupTitle, upcomingTicketGames } from "@/lib/scores";
import { useSession } from "@/lib/session";
import { space, tone } from "@/lib/theme";
import { cn } from "@/lib/utils";

import { DealCard } from "./Deals";
import { DriftRow } from "./DriftRow";
import { glass, Heading, Icon } from "./parts";
import { Tilt } from "./Tilt";

const CITY = FAN.city.split(",")[0];
const FILTERS = ["All", "Deals Available", "Game Day Specials", "FanCircle Exclusives", "Watch Parties"] as const;
type Filter = (typeof FILTERS)[number];
const fill = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const;
const rail = { paddingHorizontal: 14, gap: 9 } as const;

/** What a place's demo deals add up to, for the chips on its card. */
type Summary = { best: number; count: number; gameDay: boolean; own: boolean; groupon: boolean; first: Offer };
function summarise(offers: Offer[]): Map<string, Summary> {
  const out = new Map<string, Summary>();
  for (const o of offers) {
    if (o.partyId) continue;
    const s = out.get(o.venueName);
    out.set(o.venueName, {
      best: Math.max(s?.best ?? 0, o.savePercent), count: (s?.count ?? 0) + 1, gameDay: !!s?.gameDay || o.gameDay,
      own: !!s?.own || o.providerId === "fancircle", groupon: !!s?.groupon || o.providerId === "groupon", first: s?.first ?? o,
    });
  }
  return out;
}

function Tag({ children, tone: look }: { children: string; tone?: "green" | "red" | "quiet" }) {
  return (
    <View className={cn("min-h-[19px] justify-center rounded-full border px-[8px]", look === "green" ? "border-emerald-400/50 bg-emerald-500/20" : look === "red" ? "border-primary bg-background/70" : "border-edge-25 bg-background/70")}>
      <Text className={cn("text-[9.5px] leading-[12px]", look === "green" ? "font-bodys text-emerald-700 dark:text-emerald-300" : look === "quiet" ? "font-bodym uppercase text-foreground/70" : "font-bodys text-foreground")}>{children}</Text>
    </View>
  );
}
function DealTags({ summary, full }: { summary?: Summary; full?: boolean }) {
  if (!summary) return null;
  return (
    <View className="flex-row flex-wrap gap-[5px] pt-[5px]">
      <Tag tone="green">{`Save up to ${summary.best}%`}</Tag>
      <Tag>{`${summary.count} ${summary.count === 1 ? "deal" : "deals"}`}</Tag>
      {full && summary.gameDay ? <Tag>Game Day Special</Tag> : null}
      {full && summary.own ? <Tag tone="red">FanCircle Exclusive</Tag> : null}
      {full && summary.groupon ? <Tag>Groupon Deal</Tag> : null}
      {full ? <Tag tone="quiet">Demo</Tag> : null}
    </View>
  );
}
/** A sample place opens its first demo deal; one with no deal is only shown. */
function PlaceLink({ place, summary, children, width }: { place: Restaurant; summary?: Summary; children: ReactNode; width?: number }) {
  const label = `${place.name}. ${place.detail}. Sample venue${summary ? `. ${summary.count} demo ${summary.count === 1 ? "deal" : "deals"}` : ""}`;
  if (!summary) return <View accessible accessibilityLabel={label} style={{ width }}>{children}</View>;
  return (
    <Link href={`/deal/${encodeURIComponent(summary.first.id)}`} asChild>
      <Pressable accessibilityRole="link" accessibilityLabel={label} style={{ width }}>{children}</Pressable>
    </Link>
  );
}

function GameTile({ game, on, onPress }: { game: Game; on: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${matchupTitle(game)}, ${gameTimeET(game.date)}`} onPress={onPress}>
      <Tilt radius={18} max={6}>
        <View className={cn("h-[99px] w-[136px] gap-[3px] overflow-hidden rounded-[18px] border bg-card px-[11px] pb-[11px] pt-[10px]", on ? "border-primary" : "border-edge-20")}>
          <LinearGradient colors={[tone.shine, tone.none]} style={{ position: "absolute", top: 0, left: 0, right: 0, height: 46 }} />
          {on ? <LinearGradient colors={[tone.none, tone.redGlow]} style={fill} /> : null}
          <View className="h-[28px] flex-row items-center gap-[7px]">
            <Image cachePolicy="memory-disk" source={game.home.logo} style={{ width: 26, height: 26 }} contentFit="contain" />
            <Text className="font-body text-[9px] uppercase text-foreground/60" style={{ letterSpacing: 1 }}>vs</Text>
            <Image cachePolicy="memory-disk" source={game.away.logo} style={{ width: 26, height: 26 }} contentFit="contain" />
          </View>
          <Text className="font-bodys text-[11.5px] leading-[14px] text-foreground" style={{ letterSpacing: -0.2 }} numberOfLines={2}>{matchupTitle(game)}</Text>
          <Text className="font-body text-[9.5px] leading-[13px] text-foreground/70" numberOfLines={1}>{gameTimeET(game.date)}</Text>
        </View>
      </Tilt>
    </Pressable>
  );
}

const partyWhen = (e: FanEvent) => (e.date ? `${dayLabel(e.date)}${e.time ? ` · ${e.time}` : ""}` : "Date pending");
/** A sample watch party as the website's crowd card. Seat numbers are illustrations, never bookings. */
function CrowdCard({ event, going }: { event: FanEvent; going: boolean }) {
  const seats = Math.max(0, event.reserved ?? 0);
  const attending = Math.min(seats, Math.max(0, event.rsvps ?? 0));
  const left = seats - attending;
  return (
    <Link href={`/event/${event.id}`} asChild>
      <Pressable accessibilityRole="link" accessibilityLabel={`Sample watch party. ${event.title}, ${event.venue ?? "venue pending"}, ${partyWhen(event)}`} style={{ width: 204 }}>
        <Tilt radius={22}>
          <View className={cn("h-[228px] rounded-[22px] bg-card px-[13px] pb-item pt-[13px]", "border border-edge-20")}>
            <View className="flex-row items-center gap-[10px] pb-[9px]">
              <Image cachePolicy="memory-disk" source={img(event.logo)} style={{ width: 40, height: 40 }} contentFit="contain" />
              <View className="flex-1">
                <Text className="font-bodys text-[9.5px] uppercase text-red-400" style={{ letterSpacing: 0.5 }} numberOfLines={1}>{event.teams[0] ?? "Watch party"}</Text>
                <Text className="font-bodys text-[13.5px] leading-[17px] text-foreground" numberOfLines={2}>{event.title}</Text>
              </View>
            </View>
            <View className="flex-row items-center gap-[6px]">
              <Icon sf="mappin" md="location_on" size={11} />
              <Text className="flex-1 font-body text-[11px] leading-[19px] text-foreground/75" numberOfLines={1}>{event.venue ?? "Venue pending"}</Text>
            </View>
            <View className="flex-row items-center gap-[6px]">
              <Icon sf="calendar" md="calendar_today" size={11} />
              <Text className="flex-1 font-body text-[11px] leading-[19px] text-foreground/75" numberOfLines={1}>{partyWhen(event)}</Text>
            </View>
            <View className="flex-1 flex-row items-end justify-between gap-stack pb-[10px]">
              <Text className="flex-1 font-bodym text-[11.5px] leading-[16px] text-foreground">{seats ? `${attending} attending · ${left} ${left === 1 ? "spot" : "spots"} left` : "Seats not set"}</Text>
              <Text className="font-bodym text-[8.5px] uppercase text-foreground/60" style={{ letterSpacing: 0.8 }}>Sample</Text>
            </View>
            <Dark className="h-[32px] items-center justify-center overflow-hidden rounded-full border border-primary">
              <LinearGradient colors={[tone.redTop, tone.redDeep]} style={fill} />
              <Text className="font-bodys text-[11.5px] text-foreground">{going ? "You're going" : "Join Watch Party"}</Text>
            </Dark>
          </View>
        </Tilt>
      </Pressable>
    </Link>
  );
}

/** Restaurants & Bars inside Discover, section for section as on the website: games, deal filters, sliding demo deals, places, exclusives, watch parties and going solo. */
export function WhereToWatch() {
  const { going } = useSession();
  const day = today();
  const [filter, setFilter] = useState<Filter>("All");
  const [games, setGames] = useState<Game[] | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  useEffect(() => {
    loadScores().then((all) => setGames(upcomingTicketGames(all).slice(0, 12))).catch(() => setGames([]));
  }, []);

  const offers = useMemo(() => offersOn(day).filter((o) => offerState(o, day) === "available").sort((a, b) => b.savePercent - a.savePercent), [day]);
  const summaries = useMemo(() => summarise(offers), [offers]);
  // One deal per place and title, so the same offer does not repeat side by side.
  const spread = (list: Offer[]) => {
    const seen = new Set<string>();
    return list.filter((o) => !seen.has(o.venueName + o.title) && Boolean(seen.add(o.venueName + o.title))).slice(0, 10);
  };
  const gameDeals = useMemo(() => spread(offers.filter((o) => (filter === "FanCircle Exclusives" ? o.providerId === "fancircle" : filter === "Game Day Specials" ? o.gameDay : true) && (filter !== "All" || o.gameDay || !o.partyId))), [offers, filter]);
  const exclusives = useMemo(() => spread(offers.filter((o) => o.providerId === "fancircle")), [offers]);
  const places = RESTAURANTS.filter((r) => filter === "All" || summaries.has(r.name));
  const chosen = games?.find((g) => g.id === picked);
  const parties = useMemo(() => upcoming(EVENTS.filter((e) => e.isWatchParty)), []);
  const crowd = (chosen ? parties.filter((e) => e.teams.some((t) => t === chosen.home.name || t === chosen.away.name)) : parties).slice(0, 8);
  const circles = teamsIn(CITY).slice(0, 5);
  const partiesOnly = filter === "Watch Parties";

  return (
    <View className="gap-[20px] pt-[10px]">
      <View className="gap-[8px]">
        <Pressable accessibilityRole="button" accessibilityLabel="Venue map" onPress={go("/map")} className="ml-[14px] min-h-[44px] justify-center self-start active:opacity-70">
          <View className={cn("h-[32px] flex-row items-center gap-[6px] rounded-full px-[13px]", glass)}>
            <Icon sf="map" md="map" size={14} />
            <Text className="font-bodym text-[11px] text-foreground">Venue map</Text>
          </View>
        </Pressable>

        {games === null ? (
          <View className="flex-row gap-[9px] px-[14px]">{[0, 1, 2].map((i) => <View key={i} className="h-[99px] w-[136px] rounded-[18px] bg-muted" />)}</View>
        ) : games.length ? (
          <DriftRow data={games} keyExtractor={(g) => g.id} itemWidth={136} gap={9} accessibilityLabel="Upcoming games" renderItem={(g) => <GameTile game={g} on={g.id === picked} onPress={() => setPicked(g.id === picked ? null : g.id)} />} />
        ) : (
          <Text className="px-[18px] font-body text-[12px] text-foreground/70">No upcoming games in the scores feed right now.</Text>
        )}

        <ScrollView horizontal accessibilityRole="tablist" showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 14, gap: 8 }}>
          {FILTERS.map((f) => (
            <Pressable key={f} accessibilityRole="tab" accessibilityState={{ selected: f === filter }} onPress={() => setFilter(f)} className="min-h-[44px] min-w-[44px] justify-center active:opacity-70">
              <Dark when={f === filter} className={cn("h-[32px] items-center justify-center overflow-hidden rounded-full px-item", f === filter ? "border border-primary" : glass)}>
                {f === filter ? <LinearGradient colors={[tone.redTop, tone.redDeep]} style={fill} /> : null}
                <Text className={cn("text-[11.5px] text-foreground", f === filter ? "font-bodys" : "font-body")}>{f}</Text>
              </Dark>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {partiesOnly ? null : (
        <>
          <View>
            <Heading lead={filter === "FanCircle Exclusives" ? "FanCircle" : "Game Day"} bold={filter === "FanCircle Exclusives" ? "Exclusives" : "Deals"} note={gameDeals.length ? "Demo offers · no restaurant has agreed to these yet" : undefined} />
            {gameDeals.length ? (
              <DriftRow data={gameDeals} keyExtractor={(o) => o.id} itemWidth={208} gap={9} speed={20} accessibilityLabel="Game day deals" renderItem={(o) => <DealCard offer={o} day={day} width={208} />} />
            ) : (
              <Text className="px-[18px] font-body text-[12px] text-foreground/70">No game day deals in {CITY} right now.</Text>
            )}
            <Link href="/my-deals" asChild>
              <Pressable accessibilityRole="link" className={cn("mx-[14px] mt-item min-h-[44px] flex-row items-center gap-item rounded-full px-inset active:opacity-70", glass)}>
                <Icon sf="tag" md="sell" size={15} />
                <Text className="flex-1 font-bodym text-[12px] text-foreground">My Deals & Rewards</Text>
                <Icon sf="chevron.right" size={11} />
              </Pressable>
            </Link>
          </View>

          <View>
            <Heading lead="Sample" bold="Restaurants & Bars" note="Sample venues · the live list of places within 10 miles is on the website until sign-in is connected" />
            {places.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={rail}>
                {places.map((r) => (
                  <PlaceLink key={r.id} place={r} summary={summaries.get(r.name)} width={236}>
                    <Tilt radius={22}>
                      <Dark className="h-[170px] justify-end overflow-hidden rounded-[22px] border border-edge-20 bg-card px-[13px] pb-[12px]">
                        <Image cachePolicy="memory-disk" source={img(r.image)} style={fill} contentFit="cover" transition={200} />
                        <LinearGradient colors={[tone.clear, tone.shade]} locations={[0.3, 1]} style={fill} />
                        <Text className="font-bodys text-[17px] leading-[20px] text-foreground" style={{ letterSpacing: -0.3 }} numberOfLines={1}>{r.name}</Text>
                        <Text className="font-body text-[11.5px] leading-[17px] text-foreground/85" numberOfLines={1}>{r.detail} • Sample</Text>
                        <DealTags summary={summaries.get(r.name)} />
                      </Dark>
                    </Tilt>
                  </PlaceLink>
                ))}
              </ScrollView>
            ) : (
              <Text className="px-[18px] font-body text-[12px] text-foreground/70">No sample place has a deal under this filter.</Text>
            )}
          </View>

          {places.length ? (
            <View>
              <Heading lead="All" bold="Sample Places" note="Illustrations · no ratings, hours or confirmed games" />
              <View className="gap-item px-[14px]">
                {places.map((r) => (
                  <PlaceLink key={r.id} place={r} summary={summaries.get(r.name)}>
                    <Tilt radius={24}>
                      <Dark className="h-[198px] justify-end overflow-hidden rounded-[24px] border border-edge-20 bg-card px-inset pb-[14px]">
                        <Image cachePolicy="memory-disk" source={img(r.image)} style={fill} contentFit="cover" transition={200} />
                        <LinearGradient colors={[tone.clear, tone.shade]} locations={[0.2, 1]} style={fill} />
                        <Text className="font-bodys text-[22px] leading-[26px] text-foreground" style={{ letterSpacing: -0.5 }} numberOfLines={1}>{r.name}</Text>
                        <Text className="font-body text-[11.5px] leading-[17px] text-foreground/85" numberOfLines={1}>{r.detail}</Text>
                        <Text className="font-body text-[10.5px] leading-[16px] text-foreground/70">Sample venue • Game not confirmed</Text>
                        <View className="flex-row items-end gap-stack">
                          <View className="flex-1"><DealTags summary={summaries.get(r.name)} full /></View>
                          {summaries.has(r.name) ? (
                            <View className="h-[26px] flex-row items-center gap-inline rounded-full border border-edge-30 bg-foreground/15 px-[10px]">
                              <Text className="font-bodys text-[10.5px] text-foreground">View Deals</Text>
                              <Icon sf="arrow.right" md="arrow_forward" size={11} />
                            </View>
                          ) : null}
                        </View>
                      </Dark>
                    </Tilt>
                  </PlaceLink>
                ))}
                <View className={cn("gap-stack rounded-[24px] p-inset", glass)}>
                  <Text className="font-bodys text-[14px] text-foreground">Restaurants near you</Text>
                  <Text className="font-body text-[12px] leading-[17px] text-foreground/75">The live Google list of places within 10 miles needs a FanCircle sign-in, which isn't connected in the app yet. Until then you can look in Google Maps.</Text>
                  <Pressable dark accessibilityRole="link" onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`sports bars near ${FAN.city}`)}`).catch(() => {})} className="min-h-[44px] flex-row items-center justify-center gap-stack self-start rounded-full bg-primary px-margin active:opacity-70">
                    <Icon sf="map" md="map" size={15} />
                    <Text className="font-bodys text-[12.5px] text-primary-foreground">Search in Google Maps</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          ) : null}

          {exclusives.length && filter !== "FanCircle Exclusives" ? (
            <View>
              <Heading lead="FanCircle" bold="Exclusives" note="Demo coupons you can activate to try the wallet" />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={rail}>
                {exclusives.map((o) => <DealCard key={o.id} offer={o} day={day} width={208} />)}
              </ScrollView>
            </View>
          ) : null}
        </>
      )}

      <View>
        <Heading lead="Find" bold="Your Crowd" note={crowd.length ? "Sample watch parties · not live attendance" : undefined} />
        {crowd.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={rail}>
            {crowd.map((e) => <CrowdCard key={e.id} event={e} going={going.includes(e.id)} />)}
          </ScrollView>
        ) : (
          <Text className="px-[18px] font-body text-[12px] leading-[17px] text-foreground/70">{chosen ? `No watch party for ${matchupTitle(chosen)} yet.` : "No watch parties yet."}</Text>
        )}
        <View className="flex-row gap-stack px-[18px] pt-item">
          <Icon sf="person.2" md="group" size={12} />
          <Text className="flex-1 font-body text-[10.5px] leading-[15px] text-foreground/60">Fan names and check-ins appear only when fans choose to share them. None are shared yet.</Text>
        </View>
      </View>

      <View className={cn("mx-[14px] rounded-[24px] px-[15px] py-inset", glass)}>
        <Text accessibilityRole="header" className="font-body text-[22px] leading-[26px] text-foreground" style={{ letterSpacing: -0.6 }}>Going <Text className="font-bodys">Solo?</Text></Text>
        <Text className="pt-stack font-body text-[12px] leading-[18px] text-foreground/70">You don't need a group. Pick a game above and find where fans of your team are gathering.</Text>
        <View className="my-item min-h-[38px] flex-row items-center gap-stack rounded-[14px] border border-edge-20 bg-pane-5 px-item">
          <Icon sf="tv" md="tv" size={14} />
          <Text className="flex-1 font-bodys text-[12px] text-foreground" numberOfLines={1}>{chosen ? matchupTitle(chosen) : "No game picked yet"}</Text>
          {chosen ? <Text className="font-body text-[10px] text-foreground/70">{gameTimeET(chosen.date)}</Text> : null}
        </View>
        <View className="gap-stack pb-item">
          {crowd.slice(0, 3).map((e) => (
            <Link key={e.id} href={`/event/${e.id}`} asChild>
              <Pressable accessibilityRole="link" accessibilityLabel={`${e.title}. Public watch party, sample`} className="min-h-[52px] flex-row items-center gap-[11px] rounded-[18px] border border-edge-20 bg-pane-5 px-item active:opacity-70">
                <Image cachePolicy="memory-disk" source={img(e.logo)} style={{ width: 30, height: 30 }} contentFit="contain" />
                <View className="flex-1">
                  <Text className="font-bodys text-[12.5px] text-foreground" numberOfLines={1}>{e.title}</Text>
                  <Text className="font-body text-[10px] text-foreground/60">Public watch party · sample</Text>
                </View>
                <Icon sf="arrow.right" md="arrow_forward" size={13} />
              </Pressable>
            </Link>
          ))}
        </View>
        {circles.length ? (
          <>
            <Text className="pb-stack font-bodym text-[9.5px] uppercase text-foreground/60" style={{ letterSpacing: 1.3 }}>Local fan circles</Text>
            <View className="flex-row flex-wrap gap-x-stack pb-stack">
              {circles.map((t) => (
                <Link key={t.id} href={`/team/${t.id}`} asChild>
                  <Pressable accessibilityRole="link" accessibilityLabel={`${t.name} fan circle`} className="min-h-[44px] justify-center active:opacity-70">
                    <View className="h-[34px] flex-row items-center gap-[7px] rounded-full border border-edge-20 bg-pane-5 pl-[7px] pr-item">
                      <Image cachePolicy="memory-disk" source={img(t.logo)} style={{ width: 22, height: 22 }} contentFit="contain" />
                      <Text className="font-body text-[11.5px] text-foreground">{t.name}</Text>
                    </View>
                  </Pressable>
                </Link>
              ))}
            </View>
          </>
        ) : null}
        <View accessible accessibilityLabel="Check in, not available yet" className="h-[36px] flex-row items-center gap-stack self-start rounded-full border border-dashed border-edge-25 px-inset">
          <Icon sf="mappin" md="location_on" size={13} />
          <Text className="font-body text-[11.5px] text-foreground/60">Check in · not available yet</Text>
        </View>
      </View>

      <Text className="px-margin text-center font-body text-[9.5px] leading-[14px] text-foreground/55" style={{ paddingBottom: space.stack }}>
        Places shown here are samples until the live restaurant list is connected. Games and times come from the live scores feed. Watch parties marked Sample are illustrations, not live attendance or reservations. Deals marked Demo are examples only: no restaurant or provider has agreed to them and nothing can be bought.
      </Text>
    </View>
  );
}
