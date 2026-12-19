import { Image } from "expo-image";
import { Link, router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from "react-native";

import { JoinButton } from "@/components/fc/JoinButton";
import { WhereToWatch } from "@/components/fc/WhereToWatch";
import { EventCard, glass, Icon, Screen, SectionTitle, Tile, useTabPadding } from "@/components/fc/parts";
import { Shelf } from "@/components/ui/Shelf";
import { EVENTS, FAN, img, searchEvents, teamsIn, upcoming } from "@/lib/content";
import { READABLE_WIDTH, readable } from "@/lib/layout";
import { space, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

const SHOWS = ["All", "Where to Watch", "Watch Parties", "Events"] as const;
type Show = (typeof SHOWS)[number];
const CITY = FAN.city.split(",")[0];

export default function DiscoverScreen() {
  const c = useThemeColors();
  const pad = useTabPadding();
  const { width } = useWindowDimensions();
  const { show: asked } = useLocalSearchParams<{ show?: string }>();
  const [show, setShow] = useState<Show>("All");
  const [text, setText] = useState("");

  useEffect(() => {
    const match = SHOWS.find((s) => s === asked);
    if (match) setShow(match);
  }, [asked]);

  const near = useMemo(() => teamsIn(CITY), []);
  const searching = text.trim().length > 0;
  const events = useMemo(() => {
    if (show === "Where to Watch") return [];
    // All leads with watch parties, as the website's Discover does; a search looks through everything.
    const kind = EVENTS.filter((e) => (searching && show === "All") || (show === "Events" ? !e.isWatchParty : e.isWatchParty));
    return searchEvents(upcoming(kind), text);
  }, [show, text, searching]);
  const more = useMemo(() => upcoming(EVENTS.filter((e) => !e.isWatchParty)).slice(0, 10), []);

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <FlatList
          className="flex-1"
          keyboardShouldPersistTaps="handled"
          data={events}
          keyExtractor={(e) => e.id}
          contentContainerStyle={[pad, readable, { gap: space.item }]}
          renderItem={({ item }) => (
            <View className="px-inset">
              <EventCard event={item} />
            </View>
          )}
          ListHeaderComponent={
            <View className="gap-inset">
              <View className="gap-inline px-inset">
                <Text className="font-bodym text-[10px] uppercase text-foreground/80" style={{ letterSpacing: 1 }}>Discover · {CITY}</Text>
                <Text accessibilityRole="header" accessibilityLabel="Find Your Circle" className="font-headli text-[32px] leading-[36px] text-foreground">
                  Find Your{"\n"}
                  <Text className="font-headi text-primary">Circle</Text>
                </Text>
                <Text className="font-body text-[13px] leading-[18px] text-foreground/80">Teams, events, and fandom all in one place.</Text>
              </View>
              <View className="flex-row items-center gap-stack px-inset">
              <View className={cn("min-h-[48px] flex-1 flex-row items-center gap-item rounded-full px-inset", glass)}>
                <Icon sf="magnifyingglass" size={18} color={c.mutedForeground} />
                <TextInput
                  value={text}
                  onChangeText={setText}
                  placeholder="Search teams or events"
                  placeholderTextColor={c.mutedForeground}
                  returnKeyType="search"
                  autoCorrect={false}
                  accessibilityLabel="Search events"
                  className="min-h-[44px] flex-1 font-body text-[15px] text-foreground"
                />
              </View>
                <Pressable accessibilityRole="button" accessibilityLabel="Explore map" onPress={() => router.push("/map")} className={cn("h-[48px] w-[48px] items-center justify-center rounded-full active:opacity-70", glass)}>
                  <Icon sf="map" md="map" size={18} />
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel="Event calendar" onPress={() => router.push("/calendar")} className={cn("h-[48px] w-[48px] items-center justify-center rounded-full active:opacity-70", glass)}>
                  <Icon sf="calendar" md="calendar_today" size={18} />
                </Pressable>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: space.inset, gap: space.stack }}>
                <Tile label="All" sf="square.grid.2x2" md="grid_view" selected={show === "All"} onPress={() => setShow("All")} />
                <Tile label="Where to Watch" sf="fork.knife" md="restaurant" selected={show === "Where to Watch"} onPress={() => setShow("Where to Watch")} />
                <Tile label="Circles" sf="person.2" md="group" onPress={() => router.navigate("/circles")} />
                <Tile label="Watch Parties" sf="tv" md="tv" selected={show === "Watch Parties"} onPress={() => setShow("Watch Parties")} />
                <Tile label="Tickets" sf="ticket" md="confirmation_number" onPress={() => router.push("/tickets")} />
                <Tile label="Events" sf="calendar" md="calendar_today" selected={show === "Events"} onPress={() => setShow("Events")} />
              </ScrollView>

              {show === "All" && !searching ? (
                <>
                  <Shelf
                    data={near.slice(0, 5)}
                    keyExtractor={(t) => t.id}
                    itemWidth={Math.min(width, READABLE_WIDTH) - space.inset * 2}
                    inset={space.inset}
                    accessibilityLabel="Featured circles"
                    renderItem={(team) => (
                      <View className={cn("h-[176px] flex-row overflow-hidden rounded-hero p-inset", glass)}>
                        <View className="flex-1 justify-between">
                          <View className="flex-row items-center gap-stack self-start rounded-full border border-foreground/20 bg-background/60 px-item py-inline">
                            <View className="h-[6px] w-[6px] rounded-full bg-primary" />
                            <Text className="font-bodys text-[10px] uppercase text-foreground">Featured Circle</Text>
                          </View>
                          <View>
                            <Text className="font-headi text-[20px] leading-[24px] text-foreground" numberOfLines={2}>{team.name}</Text>
                            <Text className="font-body text-[12px] text-foreground/80">{team.league} · {team.place}</Text>
                          </View>
                          <JoinButton teamId={team.id} name={team.name} solid />
                        </View>
                        <Link href={`/team/${team.id}`} asChild>
                          <Pressable accessibilityRole="link" accessibilityLabel={`Open ${team.name}`} className="h-[112px] w-[112px] items-center justify-center self-center rounded-card border border-foreground/25 bg-background/70 active:opacity-70">
                            <Image source={img(team.logo)} style={{ width: 76, height: 76 }} contentFit="contain" transition={200} />
                          </Pressable>
                        </Link>
                      </View>
                    )}
                  />
                  <View>
                    <SectionTitle action={{ label: "See All", onPress: () => router.navigate("/circles") }}>Circles Near You</SectionTitle>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.inset, gap: space.stack }}>
                      {near.map((team) => (
                        <Link key={team.id} href={`/team/${team.id}`} asChild>
                          <Pressable accessibilityRole="link" accessibilityLabel={team.name} className={cn("h-[108px] w-[88px] items-center justify-center gap-inline rounded-card px-inline active:opacity-70", glass)}>
                            <Image source={img(team.logo)} style={{ width: 40, height: 40 }} contentFit="contain" transition={200} />
                            <Text className="text-center font-bodys text-[11px] leading-[14px] text-foreground" numberOfLines={2}>{team.name}</Text>
                            <Text className="font-body text-[9px] text-foreground/70">{CITY}</Text>
                          </Pressable>
                        </Link>
                      ))}
                    </ScrollView>
                  </View>
                </>
              ) : null}

              {show === "Where to Watch" ? (
                <WhereToWatch />
              ) : (
                <View className="px-inset pb-stack">
                  <Text accessibilityRole="header" className="font-head text-[17px] leading-[22px] text-foreground">{searching ? "Results" : show === "Events" ? "Events" : "Watch Parties"}</Text>
                  <Text className="font-body text-[11px] text-foreground/70">Samples · not live attendance</Text>
                </View>
              )}
            </View>
          }
          ListEmptyComponent={
            show === "Where to Watch" ? undefined : (
              <Text className="px-inset font-body text-[15px] leading-[22px] text-muted-foreground">Nothing matches "{text.trim()}". Try a team or a city.</Text>
            )
          }
          ListFooterComponent={
            show === "All" && !searching ? (
              <View className="pt-margin">
                <SectionTitle action={{ label: "See All", onPress: () => setShow("Events") }}>Upcoming Local Events</SectionTitle>
                <FlatList
                  horizontal
                  data={more}
                  keyExtractor={(e) => e.id}
                  renderItem={({ item }) => <EventCard event={item} width={300} />}
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ paddingHorizontal: space.inset, gap: space.item }}
                />
              </View>
            ) : undefined
          }
        />
      </KeyboardAvoidingView>
    </Screen>
  );
}
