import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Link } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Linking, Pressable, Text, View } from "react-native";

import { EVENTS, FAN, img, RESTAURANTS, upcoming } from "@/lib/content";
import { offersOn, offerState, today } from "@/lib/deals";
import { type Game, loadScores } from "@/lib/scores";
import { cn } from "@/lib/utils";

import { DealCard } from "./Deals";
import { DriftRow } from "./DriftRow";
import { Chip, EventCard, glass, Icon, SectionTitle } from "./parts";
import { Tilt } from "./Tilt";

const CITY = FAN.city.split(",")[0];
const FILTERS = ["All", "Deals Available", "Game Day Specials", "FanCircle Exclusives", "Watch Parties"] as const;
const fill = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const;

/** Restaurants & Bars inside Discover: tonight's games, sliding demo deals, watch party venues and the sample restaurants. */
export function WhereToWatch() {
  const day = today();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [games, setGames] = useState<Game[]>([]);
  useEffect(() => {
    loadScores().then(setGames).catch(() => {});
  }, []);

  const offers = useMemo(() => offersOn(day).filter((o) => offerState(o, day) === "available"), [day]);
  const deals = useMemo(() => {
    const shown = offers.filter((o) => (filter === "Game Day Specials" ? o.gameDay : filter === "FanCircle Exclusives" ? o.providerId === "fancircle" : filter === "Watch Parties" ? !!o.partyId : true));
    // One deal per place first, so the same offer does not repeat side by side.
    const places = new Set<string>();
    return shown.filter((o) => !places.has(o.venueName + o.title) && Boolean(places.add(o.venueName + o.title))).slice(0, 14);
  }, [offers, filter]);
  const parties = useMemo(() => upcoming(EVENTS.filter((e) => e.isWatchParty)).slice(0, 8), []);
  const dealPlaces = new Set(offers.filter((o) => !o.partyId).map((o) => o.venueName));

  return (
    <View className="gap-inset">
      <View className="gap-inline px-inset">
        <Text accessibilityRole="header" className="font-head text-[20px] leading-[26px] text-foreground">Where to Watch</Text>
        <Text className="font-body text-[12px] leading-[17px] text-foreground/80">Restaurants & Bars near {CITY}. Deals are demos: no restaurant has agreed to one and nothing can be bought.</Text>
      </View>

      {games.length ? (
        <DriftRow
          data={games.slice(0, 12)}
          keyExtractor={(g) => g.id}
          itemWidth={150}
          accessibilityLabel="Games to watch"
          renderItem={(g) => (
            <View accessible accessibilityLabel={`${g.away.name} at ${g.home.name}, ${g.detail}`} className={cn("h-[64px] w-[150px] flex-row items-center gap-stack rounded-card px-item", glass)}>
              <Image cachePolicy="memory-disk" source={g.away.logo} style={{ width: 24, height: 24 }} contentFit="contain" />
              <Image cachePolicy="memory-disk" source={g.home.logo} style={{ width: 24, height: 24 }} contentFit="contain" />
              <View className="flex-1">
                <Text className="font-head text-[12px] text-foreground" numberOfLines={1}>{g.away.abbr} at {g.home.abbr}</Text>
                <Text className="font-body text-[10px] text-foreground/70" numberOfLines={1}>{g.state === "in" ? "Live" : g.detail}</Text>
              </View>
            </View>
          )}
        />
      ) : null}

      <View className="flex-row flex-wrap gap-stack px-inset">
        {FILTERS.map((f) => <Chip key={f} label={f} selected={f === filter} onPress={() => setFilter(f)} />)}
      </View>

      <View>
        <SectionTitle>Game Day Deals</SectionTitle>
        {deals.length ? (
          <DriftRow data={deals} keyExtractor={(o) => o.id} itemWidth={232} speed={20} accessibilityLabel="Game day deals" renderItem={(o) => <DealCard offer={o} day={day} width={232} />} />
        ) : (
          <Text className="px-inset font-body text-[14px] leading-[20px] text-muted-foreground">No demo deals match this filter.</Text>
        )}
        <Link href="/my-deals" asChild>
          <Pressable accessibilityRole="link" className={cn("mx-inset mt-item min-h-[48px] flex-row items-center gap-item rounded-card px-inset active:opacity-70", glass)}>
            <Icon sf="tag" md="sell" size={18} />
            <Text className="flex-1 font-bodys text-[14px] text-foreground">My Deals & Rewards</Text>
            <Icon sf="chevron.right" size={14} />
          </Pressable>
        </Link>
      </View>

      {filter === "All" || filter === "Deals Available" ? (
        <View>
          <SectionTitle>Restaurants & Bars</SectionTitle>
          <View className="gap-item px-inset">
            {RESTAURANTS.filter((r) => filter === "All" || dealPlaces.has(r.name)).map((r) => (
              <Tilt key={r.id}>
                <View accessible accessibilityLabel={`${r.name}. ${r.detail}${dealPlaces.has(r.name) ? ". Demo deals available" : ""}`} className="h-[150px] justify-end overflow-hidden rounded-card border border-foreground/15 bg-card p-inset">
                  <Image cachePolicy="memory-disk" source={img(r.image)} style={fill} contentFit="cover" transition={200} />
                  <LinearGradient colors={["transparent", "rgba(9,9,11,0.92)"]} locations={[0.25, 1]} style={fill} />
                  <Text className="font-head text-[17px] leading-[22px] text-foreground">{r.name}</Text>
                  <Text className="font-body text-[12px] text-foreground/80">{dealPlaces.has(r.name) ? `${r.detail} · Demo deals` : r.detail}</Text>
                </View>
              </Tilt>
            ))}
            <View className={cn("gap-item rounded-card p-inset", glass)}>
              <Text className="font-head text-[15px] text-foreground">Restaurants near you</Text>
              <Text className="font-body text-[13px] leading-[18px] text-foreground/80">The live Google list of places within 10 miles needs a FanCircle sign-in, which isn't connected in the app yet. Until then you can look in Google Maps.</Text>
              <Pressable accessibilityRole="link" onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`sports bars near ${FAN.city}`)}`).catch(() => {})} className="min-h-[44px] flex-row items-center justify-center gap-stack self-start rounded-full bg-primary px-margin active:opacity-70">
                <Icon sf="map" md="map" size={16} />
                <Text className="font-bodys text-[14px] text-primary-foreground">Search in Google Maps</Text>
              </Pressable>
            </View>
          </View>
        </View>
      ) : null}

      <View>
        <SectionTitle>Watch Party Venues</SectionTitle>
        <View className="gap-item px-inset">
          {parties.map((e) => <EventCard key={e.id} event={e} />)}
        </View>
        <Text className="px-inset pt-stack font-body text-[11px] text-foreground/70">Samples · no venue has confirmed a game</Text>
      </View>
    </View>
  );
}
