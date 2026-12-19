import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, useWindowDimensions, View } from "react-native";
import { Pressable } from "@/components/fc/Press";

import { DealCard } from "@/components/fc/Deals";
import { CircleTile, EventRow, GameCard, LinkRow, PartyCard, Slide, SlideCta, VenueTile } from "@/components/fc/DiscoverCards";
import { DriftRow } from "@/components/fc/DriftRow";
import { WhereToWatch } from "@/components/fc/WhereToWatch";
import { glass, Icon, Screen, SectionTitle, Tile, useTabPadding } from "@/components/fc/parts";
import { Shelf } from "@/components/ui/Shelf";
import { EVENTS, FAN, type FanEvent, RESTAURANTS, searchEvents, type Team, teamsIn, upcoming } from "@/lib/content";
import { offersOn, offerState, today } from "@/lib/deals";
import { READABLE_WIDTH, readable } from "@/lib/layout";
import { type Game, loadScores } from "@/lib/scores";
import { useSession } from "@/lib/session";
import { space, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

const SHOWS = ["All", "Where to Watch", "Watch Parties", "Events", "Near You", "More"] as const;
type Show = (typeof SHOWS)[number];
const CITY = FAN.city.split(",")[0];
const inCity = (e: FanEvent) => e.city.toLowerCase().startsWith(CITY.toLowerCase());
type Featured = { kind: "team"; team: Team } | { kind: "event"; event: FanEvent };

export default function DiscoverScreen() {
  const c = useThemeColors();
  const pad = useTabPadding();
  const { width } = useWindowDimensions();
  const { circles } = useSession();
  const { show: asked } = useLocalSearchParams<{ show?: string }>();
  const [show, setShow] = useState<Show>("All");
  const [text, setText] = useState("");
  const [slide, setSlide] = useState(0);
  const [games, setGames] = useState<Game[]>([]);
  const day = today();

  useEffect(() => {
    const match = SHOWS.find((s) => s === asked);
    if (match) setShow(match);
  }, [asked]);
  useEffect(() => {
    loadScores().then(setGames).catch(() => {});
  }, []);

  const near = show === "Near You";
  const find = text.trim().toLowerCase();
  const hit = (...words: (string | null | undefined)[]) => !find || words.join(" ").toLowerCase().includes(find);
  const teams = useMemo(() => teamsIn(CITY).filter((t) => hit(t.name, t.league, t.place)), [find]); // eslint-disable-line react-hooks/exhaustive-deps
  // Watch parties: the fan's city first, then everywhere else; Near You keeps only the city's.
  const parties = useMemo(() => {
    const all = searchEvents(upcoming(EVENTS.filter((e) => e.isWatchParty)), text);
    const here = all.filter(inCity);
    return near ? here : [...here, ...all.filter((e) => !inCity(e))];
  }, [text, near]);
  const events = useMemo(() => {
    const all = searchEvents(upcoming(EVENTS.filter((e) => !e.isWatchParty)), text);
    const here = all.filter(inCity);
    return near || here.length ? here : all;
  }, [text, near]);
  const localEvents = events.length > 0 && events.every(inCity);
  const featured = useMemo<Featured[]>(() => {
    const first = teamsIn(CITY)[0];
    const picks = upcoming(EVENTS.filter((e) => e.image && inCity(e))).slice(0, 4);
    return [...(first ? [{ kind: "team" as const, team: first }] : []), ...picks.map((event) => ({ kind: "event" as const, event }))];
  }, []);
  const deals = useMemo(() => {
    const seen = new Set<string>();
    // Restaurant offers lead; a watch party's own offer follows.
    return [...offersOn(day)].sort((a, b) => Number(!!a.partyId) - Number(!!b.partyId)).filter((o) => offerState(o, day) === "available" && hit(o.title, o.venueName) && !seen.has(o.venueName) && Boolean(seen.add(o.venueName))).slice(0, 10);
  }, [day, find]); // eslint-disable-line react-hooks/exhaustive-deps
  const tickets = useMemo(() => games.filter((g) => g.state === "pre" && g.home.abbr !== "TBD" && hit(g.home.name, g.away.name, g.league, g.venue)).slice(0, 6), [games, find]); // eslint-disable-line react-hooks/exhaustive-deps
  const places = RESTAURANTS.filter((r) => hit(r.name, r.detail, "restaurant bar"));

  const sections = show === "All" || near;
  const stack: FanEvent[] = show === "Watch Parties" ? parties : show === "Events" ? events : [];
  const slideW = Math.min(width, READABLE_WIDTH) - space.inset * 2;
  const nothing = sections && !teams.length && !parties.length && !events.length && !deals.length && !tickets.length && !places.length;

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <FlatList
          className="flex-1"
          keyboardShouldPersistTaps="handled"
          data={stack}
          keyExtractor={(e) => e.id}
          contentContainerStyle={[pad, readable, { gap: 10 }]}
          renderItem={({ item }) => <View className="px-inset">{show === "Watch Parties" ? <PartyCard event={item} /> : <EventRow event={item} />}</View>}
          ListHeaderComponent={
            <View>
              <View className="flex-row items-start justify-between gap-item px-inset pb-[13px]">
                <View className="flex-1">
                  <Text className="pb-[5px] font-bodym text-[9px] uppercase text-foreground" style={{ letterSpacing: 2.6 }}>Discover <Text className="text-foreground/60">·  {CITY}</Text></Text>
                  <Text accessibilityRole="header" accessibilityLabel="Find Your Circle" className="font-headli text-[31px] leading-[33px] text-foreground" style={{ letterSpacing: -1 }}>
                    Find Your{"\n"}
                    <Text className="font-headi text-primary">Circle</Text>
                  </Text>
                  <Text className="max-w-[220px] pt-[7px] font-body text-[11.5px] leading-[16px] text-foreground/70">Teams, events, and fandom all in one place.</Text>
                </View>
                <View className="flex-row gap-stack pt-[2px]">
                  <Pressable accessibilityRole="button" accessibilityLabel="Explore Map" onPress={() => router.push("/map")} className={cn("h-[44px] w-[44px] items-center justify-center rounded-full active:opacity-70", glass)}>
                    <Icon sf="map" md="map" size={17} />
                  </Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel="Event Calendar" onPress={() => router.push("/calendar")} className={cn("h-[44px] w-[44px] items-center justify-center rounded-full active:opacity-70", glass)}>
                    <Icon sf="calendar" md="calendar_today" size={17} />
                  </Pressable>
                </View>
              </View>

              <View className="flex-row items-center gap-[9px] px-inset">
                <View className={cn("min-h-[44px] flex-1 flex-row items-center gap-item rounded-full px-inset", glass)}>
                  <Icon sf="magnifyingglass" size={17} color={c.mutedForeground} />
                  <TextInput
                    value={text}
                    onChangeText={setText}
                    placeholder="Search teams, events, or circles..."
                    placeholderTextColor={c.mutedForeground}
                    returnKeyType="search"
                    autoCorrect={false}
                    accessibilityLabel="Search Discover"
                    className="min-h-[44px] flex-1 font-body text-[13px] text-foreground"
                  />
                </View>
                <Pressable accessibilityRole="button" accessibilityState={{ selected: near }} accessibilityLabel={`Only show what's in ${CITY}`} onPress={() => setShow(near ? "All" : "Near You")} className={cn("h-[44px] w-[44px] items-center justify-center rounded-full active:opacity-70", near ? "border border-primary bg-primary/40" : glass)}>
                  <Icon sf="slider.horizontal.3" md="tune" size={17} />
                </Pressable>
              </View>

              <ScrollView horizontal accessibilityRole="tablist" showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: space.inset, gap: 7, paddingTop: 11, paddingBottom: 8 }}>
                <Tile label="All" sf="square.grid.2x2" md="grid_view" selected={show === "All"} onPress={() => setShow("All")} />
                <Tile label="Where to Watch" sf="fork.knife" md="restaurant" selected={show === "Where to Watch"} onPress={() => setShow("Where to Watch")} />
                <Tile label="Circles" sf="person.2" md="group" onPress={() => router.navigate("/circles")} />
                <Tile label="Watch Parties" sf="tv" md="tv" selected={show === "Watch Parties"} onPress={() => setShow("Watch Parties")} />
                <Tile label="Tickets" sf="ticket" md="confirmation_number" onPress={() => router.push("/tickets")} />
                <Tile label="Events" sf="calendar" md="calendar_today" selected={show === "Events"} onPress={() => setShow("Events")} />
                <Tile label="Near You" sf="mappin" md="location_on" selected={near} onPress={() => setShow("Near You")} />
                <Tile label="More" sf="ellipsis" md="more_horiz" selected={show === "More"} onPress={() => setShow("More")} />
              </ScrollView>

              {near ? <Text className="px-inset pt-[6px] font-body text-[10.5px] text-foreground/60">Only what's in {CITY}, the city on your profile.</Text> : null}

              {show === "All" && !find && featured.length ? (
                <View className="pt-stack">
                  <Shelf
                    data={featured}
                    keyExtractor={(f) => (f.kind === "team" ? f.team.id : f.event.id)}
                    itemWidth={slideW}
                    inset={space.inset}
                    onIndexChange={setSlide}
                    accessibilityLabel="Featured experiences"
                    renderItem={(f) =>
                      f.kind === "team" ? (
                        <Slide width={slideW} pill="Featured Circle" title={f.team.name} meta={`${f.team.league} · ${f.team.place}`} logo={f.team.logo} onPress={() => router.push(`/team/${f.team.id}`)} cta={circles.includes(f.team.id) ? <SlideCta sf="checkmark" md="check">Joined</SlideCta> : <SlideCta sf="person.2" md="group">Join Circle</SlideCta>} />
                      ) : (
                        <Slide width={slideW} pill={`Sample · ${f.event.category}`} title={f.event.title} meta={`${f.event.city}${f.event.date ? ` · ${f.event.date.slice(5).replace("-", "/")}` : ""}`} logo={f.event.logo} photo={f.event.image} onPress={() => router.push(`/event/${f.event.id}`)} cta={<SlideCta>{f.event.isWatchParty ? "Join Watch Party" : "View Event"}</SlideCta>} />
                      )
                    }
                  />
                  {featured.length > 1 ? (
                    <View className="flex-row items-center justify-center gap-item pt-item" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                      {featured.map((_, i) => <View key={i} className={cn("h-[6px] w-[6px] rounded-full", i === slide ? "bg-primary" : "bg-foreground/25")} />)}
                    </View>
                  ) : null}
                </View>
              ) : null}

              {sections && deals.length ? (
                <View className="pt-[18px]">
                  <SectionTitle note={`Demo offers in ${CITY} · nothing to buy or redeem yet`} action={{ label: "See All", onPress: () => setShow("Where to Watch") }}>Game Day Deals</SectionTitle>
                  <DriftRow data={deals} keyExtractor={(o) => o.id} itemWidth={224} speed={20} accessibilityLabel="Game day deals" renderItem={(o) => <DealCard offer={o} day={day} width={224} />} />
                </View>
              ) : null}

              {sections && teams.length ? (
                <View className="pt-[18px]">
                  <SectionTitle action={{ label: "See All", onPress: () => router.navigate("/circles") }}>Circles Near You</SectionTitle>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.inset, gap: space.item, paddingVertical: 4 }}>
                    {teams.map((team) => <CircleTile key={team.id} team={team} />)}
                  </ScrollView>
                </View>
              ) : null}

              {sections && !near && tickets.length ? (
                <View className="pt-[18px]">
                  <SectionTitle action={{ label: "See All", onPress: () => router.push("/tickets") }}>Upcoming Games & Tickets</SectionTitle>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.inset, gap: space.item, paddingVertical: 4 }}>
                    {tickets.map((g) => <GameCard key={g.id} game={g} />)}
                  </ScrollView>
                </View>
              ) : null}

              {sections && parties.length ? (
                <View className="pt-[18px]">
                  <SectionTitle note="Samples · not live attendance" action={{ label: "See All", onPress: () => setShow("Watch Parties") }}>Watch Parties</SectionTitle>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.inset, gap: space.item, paddingVertical: 4 }}>
                    {parties.slice(0, 8).map((e) => <PartyCard key={e.id} event={e} compact />)}
                  </ScrollView>
                </View>
              ) : null}

              {sections && places.length ? (
                <View className="pt-[18px]">
                  <SectionTitle note="Samples · the live Google list is on the website until sign-in is connected" action={{ label: "See All", onPress: () => setShow("Where to Watch") }}>Restaurants & Sports Bars</SectionTitle>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.inset, gap: space.item, paddingVertical: 4 }}>
                    {places.map((r) => <VenueTile key={r.id} place={r} />)}
                  </ScrollView>
                </View>
              ) : null}

              {sections && events.length ? (
                <View className="pt-[18px]">
                  <SectionTitle note="Samples · dates are not live" action={{ label: "See All", onPress: () => setShow("Events") }}>{localEvents ? "Upcoming Local Events" : "Upcoming Events"}</SectionTitle>
                  <View className="gap-[10px] px-inset">
                    {events.slice(0, 8).map((e) => <EventRow key={e.id} event={e} />)}
                  </View>
                </View>
              ) : null}

              {show === "Where to Watch" ? <View className="pt-item"><WhereToWatch /></View> : null}
              {show === "Watch Parties" || show === "Events" ? (
                <View className="pt-[18px]">
                  <SectionTitle note={show === "Events" ? "Samples · dates are not live" : "Samples · not live attendance"}>{show === "Events" ? "Upcoming Events" : "Watch Parties"}</SectionTitle>
                </View>
              ) : null}
              {show === "More" ? (
                <View className="gap-[10px] px-inset pt-[18px]">
                  <LinkRow label="Explore Map" sf="map" md="map" onPress={() => router.push("/map")} />
                  <LinkRow label="Event Calendar" sf="calendar" md="calendar_today" onPress={() => router.push("/calendar")} />
                  <LinkRow label="My Deals & Rewards" sf="tag" md="sell" onPress={() => router.push("/my-deals")} />
                  <LinkRow label="All team circles" sf="shield" md="shield" onPress={() => router.navigate("/circles")} />
                </View>
              ) : null}

              {nothing ? (
                <View className="items-center gap-stack px-inset pt-group">
                  <Icon sf="magnifyingglass" size={22} />
                  <Text accessibilityRole="header" className="font-head text-[15px] text-foreground">{near && !find ? `Nothing in ${CITY} yet` : "Nothing matches yet"}</Text>
                  <Text className="text-center font-body text-[12px] leading-[17px] text-foreground/70">{near && !find ? "Browse All to see other cities." : "Try another search or category."}</Text>
                </View>
              ) : null}
            </View>
          }
          ListEmptyComponent={
            show === "Watch Parties" || show === "Events" ? <Text className="px-inset font-body text-[13px] leading-[19px] text-muted-foreground">{find ? `Nothing matches "${text.trim()}". Try a team or a city.` : "Nothing here yet."}</Text> : undefined
          }
          ListFooterComponent={
            sections ? <Text className="px-inset pt-margin font-body text-[10px] leading-[14px] text-foreground/50">Cards marked Sample are illustrations, not live events or attendance. Games and times come from the live scores feed.</Text> : undefined
          }
        />
      </KeyboardAvoidingView>
    </Screen>
  );
}
