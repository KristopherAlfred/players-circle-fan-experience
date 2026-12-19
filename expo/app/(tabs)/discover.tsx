import { useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";

import { Chip, Display, EventCard, useTabPadding } from "@/components/fc/parts";
import { Input } from "@/components/ui/Input";
import { EVENTS, searchEvents, upcoming } from "@/lib/content";
import { readable } from "@/lib/layout";
import { space } from "@/lib/theme";

const SHOWS = ["All", "Watch Parties", "Events"] as const;
type Show = (typeof SHOWS)[number];

export default function DiscoverScreen() {
  const pad = useTabPadding();
  const { show: asked } = useLocalSearchParams<{ show?: string }>();
  const [show, setShow] = useState<Show>("All");
  const [text, setText] = useState("");

  useEffect(() => {
    const match = SHOWS.find((s) => s === asked);
    if (match) setShow(match);
  }, [asked]);

  const events = useMemo(() => {
    const kind = EVENTS.filter((e) => show === "All" || (show === "Watch Parties" ? e.isWatchParty : !e.isWatchParty));
    return searchEvents(upcoming(kind), text);
  }, [show, text]);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <FlatList
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        data={events}
        keyExtractor={(e) => e.id}
        contentContainerStyle={[pad, readable, { gap: space.item }]}
        renderItem={({ item }) => (
          <View className="px-margin">
            <EventCard event={item} />
          </View>
        )}
        ListHeaderComponent={
          <View className="gap-inset pb-stack">
            <Display className="px-margin">Find Your Circle</Display>
            <View className="px-margin">
              <Input value={text} onChangeText={setText} placeholder="Teams, cities, events" returnKeyType="search" autoCorrect={false} accessibilityLabel="Search events" />
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: space.margin, gap: space.stack }}>
              {SHOWS.map((s) => <Chip key={s} label={s} selected={s === show} onPress={() => setShow(s)} />)}
            </ScrollView>
          </View>
        }
        ListEmptyComponent={
          <Text className="px-margin pt-inset text-[17px] leading-[22px] text-muted-foreground">Nothing matches "{text.trim()}". Try a team or a city.</Text>
        }
      />
    </KeyboardAvoidingView>
  );
}
