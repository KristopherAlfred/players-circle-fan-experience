import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { JoinButton } from "@/components/fc/JoinButton";
import { EventCard, Fact, Logo, scrim, SectionTitle } from "@/components/fc/parts";
import { EmptyState } from "@/components/native";
import { ZoomTarget } from "@/components/ui/ZoomLink";
import { eventsForTeam, img, teamById } from "@/lib/content";
import { readable } from "@/lib/layout";
import { space, useThemeColors } from "@/lib/theme";

export default function TeamScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const team = teamById(String(id));

  if (!team) {
    return (
      <ZoomTarget style={{ flex: 1, backgroundColor: c.background }}>
        <EmptyState title="This team isn't available" description="Go back to Circles to find another." />
      </ZoomTarget>
    );
  }
  const events = eventsForTeam(team.name);

  return (
    <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="never" contentContainerStyle={{ paddingBottom: insets.bottom + space.pause }}>
      <ZoomTarget style={{ height: 360 }}>
        <Image source={img(team.cover)} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} contentFit="cover" transition={200} />
        <LinearGradient colors={scrim} locations={[0.35, 0.68, 1]} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />
        <View className="flex-1 flex-row items-end gap-item px-inset pb-inset" style={readable}>
          <Logo uri={team.logo} size={64} />
          <View className="flex-1">
            <Text accessibilityRole="header" className="text-[28px] font-headb leading-[34px] text-foreground">{team.name}</Text>
            <Text className="font-body text-[15px] leading-[20px] text-foreground/80">{team.league}</Text>
          </View>
        </View>
      </ZoomTarget>

      <View className="flex-row items-center gap-item px-inset pt-inset" style={readable}>
        <View className="flex-1 gap-item">
          <Fact symbol="mappin">{team.place}</Fact>
          {team.venue ? <Fact symbol="sportscourt" android="stadium">{team.venue}</Fact> : null}
        </View>
        <JoinButton teamId={team.id} name={team.name} />
      </View>

      <View className="pt-group" style={readable}>
        <SectionTitle>Events</SectionTitle>
        <View className="gap-item px-inset">
          {events.length ? events.map((e) => <EventCard key={e.id} event={e} />) : (
            <Text className="font-body text-[17px] leading-[22px] text-muted-foreground">No fan events for {team.name} yet.</Text>
          )}
        </View>
      </View>
    </ScrollView>
  );
}
