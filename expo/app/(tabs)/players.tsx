import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { FlatList, Text, View } from "react-native";

import { EventCard, glass, Icon, Screen, SectionTitle, useTabPadding } from "@/components/fc/parts";
import { ATHLETES, img, PLAYERS_EVENTS } from "@/lib/content";
import { readable } from "@/lib/layout";
import { space, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

const fill = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const;

export default function PlayersScreen() {
  const c = useThemeColors();
  const pad = useTabPadding();
  const lead = ATHLETES[1] ?? ATHLETES[0];
  return (
    <Screen>
      <FlatList
        className="flex-1"
        data={PLAYERS_EVENTS}
        keyExtractor={(e) => e.id}
        contentContainerStyle={[pad, readable, { gap: space.item }]}
        renderItem={({ item }) => (
          <View className="px-inset">
            <EventCard event={item} />
          </View>
        )}
        ListHeaderComponent={
          <View className="gap-inset pb-stack">
            <View className="mx-inset h-[196px] overflow-hidden rounded-hero border border-foreground/15 bg-card">
              <Image source={img(lead.cover)} style={{ position: "absolute", top: 0, right: 0, bottom: 0, width: "62%" }} contentFit="cover" contentPosition="top" transition={200} />
              <LinearGradient colors={["rgba(9,9,11,1)", "rgba(9,9,11,0.85)", "rgba(9,9,11,0)"]} locations={[0, 0.4, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={fill} />
              <View className="flex-1 justify-center gap-stack p-margin">
                <Text accessibilityRole="header" accessibilityLabel="Players Circle" className="font-headi text-[30px] leading-[34px] text-foreground">Players{"\n"}Circle</Text>
                <Text className="w-[60%] font-body text-[13px] leading-[18px] text-foreground/80">Exclusive access to athletes, events, and experiences.</Text>
              </View>
            </View>

            <View className="mx-inset flex-row items-center gap-inset rounded-card border border-primary/60 bg-primary/10 p-inset">
              <Icon sf="crown" md="crown" size={30} color={c.primary} />
              <View className="flex-1 gap-inline">
                <Text className="font-head text-[14px] text-foreground">Players Circle Membership</Text>
                <Text className="font-body text-[12px] leading-[17px] text-foreground/80">Unlocks athlete events, giveaways and exclusive content. Opens when FanCircle accounts are connected.</Text>
              </View>
            </View>

            <View>
              <SectionTitle>Featured Athletes</SectionTitle>
              <FlatList
                horizontal
                data={ATHLETES}
                keyExtractor={(a) => a.id}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: space.inset, gap: space.stack }}
                renderItem={({ item }) => (
                  <View accessible accessibilityLabel={`${item.name}, ${item.sport}`} className={cn("h-[160px] w-[112px] overflow-hidden rounded-card", glass)}>
                    <Image source={img(item.photo)} style={fill} contentFit="cover" contentPosition="top" transition={200} />
                    <LinearGradient colors={["transparent", "rgba(9,9,11,0.92)"]} locations={[0.45, 1]} style={fill} />
                    <View className="flex-1 justify-end p-stack">
                      <Text className="font-head text-[13px] leading-[16px] text-foreground">{item.name}</Text>
                      <Text className="font-body text-[10px] text-foreground/80">{item.sport}</Text>
                    </View>
                  </View>
                )}
              />
            </View>

            <Text accessibilityRole="header" className="px-inset font-head text-[17px] leading-[22px] text-foreground">Upcoming Players Circle Events</Text>
          </View>
        }
      />
    </Screen>
  );
}
