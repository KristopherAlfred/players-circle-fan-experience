import { Image } from "expo-image";
import { FlatList, Text, View } from "react-native";

import { Display, EventCard, useTabPadding } from "@/components/fc/parts";
import { ATHLETES, img, PLAYERS_EVENTS } from "@/lib/content";
import { readable } from "@/lib/layout";
import { space } from "@/lib/theme";

export default function PlayersScreen() {
  const pad = useTabPadding();
  return (
    <FlatList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      data={PLAYERS_EVENTS}
      keyExtractor={(e) => e.id}
      contentContainerStyle={[pad, readable, { gap: space.item }]}
      renderItem={({ item }) => (
        <View className="px-margin">
          <EventCard event={item} />
        </View>
      )}
      ListHeaderComponent={
        <View className="gap-inset pb-stack">
          <View className="gap-inline px-margin">
            <Display>Players Circle</Display>
            <Text className="text-[17px] leading-[22px] text-muted-foreground">Member events with the athletes themselves.</Text>
          </View>
          <FlatList
            horizontal
            data={ATHLETES}
            keyExtractor={(a) => a.id}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: space.margin, gap: space.inset }}
            renderItem={({ item }) => (
              <View className="w-[84px] items-center gap-stack" accessible accessibilityLabel={`${item.name}, ${item.sport}`}>
                <Image source={img(item.photo)} style={{ width: 76, height: 76, borderRadius: 38 }} contentFit="cover" contentPosition="top" transition={200} />
                <Text className="text-center text-[13px] font-semibold leading-[16px] text-foreground">{item.name}</Text>
              </View>
            )}
          />
        </View>
      }
    />
  );
}
