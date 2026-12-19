import { useMemo, useState } from "react";
import { FlatList, Linking, Platform, ScrollView, Text, View } from "react-native";
import { Pressable } from "@/components/fc/Press";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EventMap, mapAvailable } from "@/components/fc/EventMap";
import { Chip, EventCard, glass, Icon, Screen, useBarHeight } from "@/components/fc/parts";
import { EVENTS, upcoming } from "@/lib/content";
import { readable } from "@/lib/layout";
import { space } from "@/lib/theme";
import { cn } from "@/lib/utils";

/** The website's Explore Map: sample events pinned at approximate city positions, with the same events as a list. */
export default function MapScreen() {
  const insets = useSafeAreaInsets();
  const bar = useBarHeight();
  const [city, setCity] = useState("All cities");
  const [mode, setMode] = useState<"Map" | "List">(mapAvailable ? "Map" : "List");
  const [picked, setPicked] = useState<string | null>(null);
  const cities = useMemo(() => ["All cities", ...[...new Set(EVENTS.map((e) => e.city))].sort()], []);
  const events = useMemo(() => upcoming(EVENTS.filter((e) => city === "All cities" || e.city === city)), [city]);
  const pins = useMemo(() => events.flatMap((e) => (e.location ? [{ id: e.id, title: e.title, lat: e.location.lat, lng: e.location.lng }] : [])), [events]);
  const chosen = events.find((e) => e.id === picked && e.location) ?? events.find((e) => e.location);
  const showMap = mapAvailable && mode === "Map" && pins.length > 0;

  return (
    <Screen back>
      <FlatList
        className="flex-1"
        data={showMap ? [] : events}
        keyExtractor={(e) => e.id}
        contentContainerStyle={[readable, { paddingTop: bar + space.inset, paddingBottom: insets.bottom + space.pause, gap: space.item }]}
        renderItem={({ item }) => <View className="px-inset"><EventCard event={item} /></View>}
        ListHeaderComponent={
          <View className="gap-inset pb-stack">
            <View className="gap-inline px-inset">
              <Text className="font-bodym text-[10px] uppercase text-foreground/80" style={{ letterSpacing: 1 }}>Discover</Text>
              <Text accessibilityRole="header" className="font-headb text-[26px] leading-[32px] text-foreground">Explore Map</Text>
              <Text className="font-body text-[11px] text-foreground/70">Sample events and previews · locations are approximate city positions, not venue addresses</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.inset, gap: space.stack }}>
              {cities.map((name) => <Chip key={name} label={name} selected={name === city} onPress={() => { setCity(name); setPicked(null); }} />)}
            </ScrollView>
            {mapAvailable ? (
              <View className="flex-row gap-stack px-inset">
                <Chip label="Map" selected={mode === "Map"} onPress={() => setMode("Map")} />
                <Chip label="List" selected={mode === "List"} onPress={() => setMode("List")} />
              </View>
            ) : (
              <Text className="px-inset font-body text-[12px] leading-[17px] text-muted-foreground">
                {Platform.OS === "ios" ? "The map needs the latest version of the app and iOS 17. Here are the same events as a list." : "The map is on iPhone for now. Here are the same events as a list."}
              </Text>
            )}
            {showMap ? (
              <View className="gap-item px-inset">
                <View className="h-[380px] overflow-hidden rounded-card border border-foreground/15 bg-card">
                  <EventMap pins={pins} selected={chosen?.id ?? null} onSelect={setPicked} style={{ flex: 1 }} />
                </View>
                {chosen ? (
                  <>
                    <EventCard event={chosen} />
                    <Pressable accessibilityRole="link" onPress={() => Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${chosen.location!.lat},${chosen.location!.lng}`).catch(() => {})} className={cn("min-h-[44px] flex-row items-center justify-center gap-stack rounded-full active:opacity-70", glass)}>
                      <Icon sf="arrow.right" size={16} />
                      <Text className="font-bodys text-[14px] text-foreground">Directions to {chosen.city} · approximate</Text>
                    </Pressable>
                  </>
                ) : null}
              </View>
            ) : null}
          </View>
        }
        ListEmptyComponent={showMap ? undefined : <Text className="px-inset font-body text-[15px] leading-[22px] text-muted-foreground">No sample events in {city} yet. Try another city.</Text>}
      />
    </Screen>
  );
}
