import { Dark } from "@/components/fc/Dark";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useRef, useState } from "react";
import { FlatList, ScrollView, Text, View } from "react-native";

import { Chip, EventCard, glass, Icon, Screen, SectionTitle, Tile, useTabPadding } from "@/components/fc/parts";
import { Tilt } from "@/components/fc/Tilt";
import { ATHLETES, img, PLAYERS_FILTERS, playersEventsIn } from "@/lib/content";
import { readable } from "@/lib/layout";
import { space, tone, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

const fill = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const;

export default function PlayersScreen() {
  const c = useThemeColors();
  const pad = useTabPadding();
  const lead = ATHLETES[1] ?? ATHLETES[0];
  const [filter, setFilter] = useState<string>("All");
  const list = useRef<FlatList>(null);
  const [marks, setMarks] = useState({ athletes: 0, events: 0 });
  const jump = (y: number) => list.current?.scrollToOffset({ offset: Math.max(0, y - space.inset), animated: true });
  return (
    <Screen>
      <FlatList
        ref={list}
        className="flex-1"
        data={playersEventsIn(filter)}
        ListEmptyComponent={<Text className="px-inset font-body text-[14px] leading-[20px] text-muted-foreground">No {filter.toLowerCase()} in this preview yet.</Text>}
        ListFooterComponent={<Text className="px-inset pt-stack font-body text-[11px] leading-[16px] text-muted-foreground">Players Circle previews · events and sponsorships not confirmed</Text>}
        keyExtractor={(e) => e.id}
        contentContainerStyle={[pad, readable, { gap: space.item }]}
        renderItem={({ item }) => (
          <View className="px-inset">
            <EventCard event={item} />
          </View>
        )}
        ListHeaderComponent={
          <View className="gap-inset pb-stack">
            <View className="mx-inset">
            <Tilt radius={28} max={6}>
            <Dark className="h-[196px] overflow-hidden rounded-[28px] border border-edge-20 bg-card">
              <Image cachePolicy="memory-disk" source={img(lead.cover)} style={{ position: "absolute", top: 0, right: 0, bottom: 0, width: "62%" }} contentFit="cover" contentPosition="top" transition={200} />
              <LinearGradient colors={[tone.black, tone.shade, tone.none]} locations={[0, 0.4, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={fill} />
              <View className="flex-1 justify-center gap-stack p-margin">
                <Text accessibilityRole="header" accessibilityLabel="Players Circle" className="font-headi text-[30px] leading-[34px] text-foreground">Players{"\n"}Circle</Text>
                <Text className="w-[60%] font-body text-[13px] leading-[18px] text-foreground/80">Exclusive access to athletes, events, and experiences.</Text>
              </View>
            </Dark>
            </Tilt>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" contentContainerStyle={{ paddingHorizontal: space.inset, gap: space.stack }}>
              <Tile label="Players Circle" sf="crown" md="crown" selected onPress={() => jump(0)} />
              <Tile label="Athletes" sf="person.2" md="group" onPress={() => jump(marks.athletes)} />
              <Tile label="Events" sf="calendar" md="calendar_month" onPress={() => jump(marks.events)} />
              <Tile label="Exclusive" sf="lock" md="lock" onPress={() => jump(marks.events)} />
            </ScrollView>

            <View className="mx-inset">
            <Tilt radius={22} max={5}>
            <View className="flex-row items-center gap-inset rounded-[22px] border border-primary/60 bg-primary/10 p-inset">
              <Icon sf="crown" md="crown" size={30} color={c.primary} />
              <View className="flex-1 gap-inline">
                <Text className="font-head text-[14px] text-foreground">Players Circle Membership</Text>
                <Text className="font-body text-[12px] leading-[17px] text-foreground/80">Unlocks athlete events, giveaways and exclusive content. Opens when FanCircle accounts are connected.</Text>
              </View>
            </View>
            </Tilt>
            </View>

            <View onLayout={(e) => { const y = e.nativeEvent.layout.y; setMarks((m) => (m.athletes === y ? m : { ...m, athletes: y })); }}>
              <SectionTitle>Featured Athletes</SectionTitle>
              <FlatList
                horizontal
                data={ATHLETES}
                keyExtractor={(a) => a.id}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: space.inset, gap: space.stack }}
                renderItem={({ item }) => (
                  <Tilt radius={20} max={7}>
                  <Dark accessible accessibilityLabel={`${item.name}, ${item.sport}`} className={cn("h-[166px] w-[116px] overflow-hidden rounded-[20px]", glass)}>
                    <Image cachePolicy="memory-disk" source={img(item.photo)} style={fill} contentFit="cover" contentPosition="top" transition={200} />
                    <LinearGradient colors={[tone.none, tone.shade]} locations={[0.45, 1]} style={fill} />
                    <View className="flex-1 justify-end p-stack">
                      <Text className="font-head text-[13px] leading-[16px] text-foreground">{item.name}</Text>
                      <Text className="font-body text-[10px] text-foreground/80">{item.sport}</Text>
                    </View>
                  </Dark>
                  </Tilt>
                )}
              />
            </View>

            <View className="gap-stack" onLayout={(e) => { const y = e.nativeEvent.layout.y; setMarks((m) => (m.events === y ? m : { ...m, events: y })); }}>
              <Text accessibilityRole="header" className="px-inset font-head text-[16px] leading-[21px] text-foreground">Upcoming Players Circle Events</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.inset, gap: space.stack }}>
                {PLAYERS_FILTERS.map((f) => <Chip key={f} label={f} selected={f === filter} onPress={() => setFilter(f)} />)}
              </ScrollView>
            </View>
          </View>
        }
      />
    </Screen>
  );
}
