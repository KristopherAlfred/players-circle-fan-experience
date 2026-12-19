import { Image } from "expo-image";
import { Link, router } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";

import { EventCard, Logo, SectionTitle, useTabPadding } from "@/components/fc/parts";
import { eventById, FAN, img, teamById } from "@/lib/content";
import { readable } from "@/lib/layout";
import { useSession } from "@/lib/session";

function Start({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className="min-h-[44px] items-center justify-center self-start rounded-full bg-secondary px-margin active:opacity-70">
      <Text className="text-[17px] font-semibold text-foreground">{label}</Text>
    </Pressable>
  );
}

export default function ProfileScreen() {
  const pad = useTabPadding();
  const { going, circles } = useSession();
  const events = going.map(eventById).filter((e) => e !== undefined);
  const teams = circles.map(teamById).filter((t) => t !== undefined);

  return (
    <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={[pad, readable]}>
      <View className="flex-row items-center gap-inset px-margin">
        <Image source={img(FAN.avatar)} style={{ width: 84, height: 84, borderRadius: 42 }} contentFit="cover" transition={200} accessibilityLabel={FAN.name} />
        <View className="flex-1 gap-inline">
          <Text accessibilityRole="header" className="text-[28px] font-bold leading-[34px] text-foreground">{FAN.name}</Text>
          <Text className="text-[15px] leading-[20px] text-muted-foreground">@{FAN.handle}</Text>
        </View>
      </View>
      <Text className="px-margin pt-item text-[17px] leading-[22px] text-foreground">{FAN.bio}</Text>
      <Text className="px-margin pt-stack text-[13px] leading-[18px] text-muted-foreground">Sample profile. Your own arrives when FanCircle accounts are connected.</Text>

      <View className="pt-group">
        <SectionTitle>My Events</SectionTitle>
        <View className="gap-item px-margin">
          {events.length ? events.map((e) => <EventCard key={e.id} event={e} />) : (
            <>
              <Text className="text-[17px] leading-[22px] text-muted-foreground">Events you say you're going to appear here.</Text>
              <Start label="Find an event" onPress={() => router.navigate("/discover")} />
            </>
          )}
        </View>
      </View>

      <View className="pt-group">
        <SectionTitle>My Circles</SectionTitle>
        <View className="px-margin">
          {teams.length ? teams.map((t) => (
            <Link key={t.id} href={`/team/${t.id}`} asChild>
              <Pressable accessibilityRole="link" className="min-h-[64px] flex-row items-center gap-item active:opacity-70">
                <Logo uri={t.logo} />
                <View className="flex-1">
                  <Text className="text-[17px] font-semibold leading-[22px] text-foreground">{t.name}</Text>
                  <Text className="text-[15px] leading-[20px] text-muted-foreground">{t.place}</Text>
                </View>
              </Pressable>
            </Link>
          )) : (
            <View className="gap-item">
              <Text className="text-[17px] leading-[22px] text-muted-foreground">Circles you join appear here.</Text>
              <Start label="Join a circle" onPress={() => router.navigate("/circles")} />
            </View>
          )}
        </View>
      </View>
    </ScrollView>
  );
}
