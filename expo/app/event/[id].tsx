import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyState } from "@/components/native";
import { Fact, scrim } from "@/components/fc/parts";
import { GlassButton } from "@/components/ui/GlassButton";
import { useToast } from "@/components/ui/Toast";
import { ZoomTarget } from "@/components/ui/ZoomLink";
import { dayLabel, eventById, img } from "@/lib/content";
import { success } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { useSession } from "@/lib/session";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";

export default function EventScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { going, toggleGoing } = useSession();
  const event = eventById(String(id));

  if (!event) {
    return (
      <ZoomTarget style={{ flex: 1, backgroundColor: c.background }}>
        <EmptyState title="This event isn't available" description="It may have moved. Go back to see what's on." />
      </ZoomTarget>
    );
  }
  const isGoing = going.includes(event.id);
  const place = event.venue && event.venue !== "Venue pending" ? `${event.venue}, ${event.city}` : `${event.city} · venue to be announced`;

  return (
    <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="never" contentContainerStyle={{ paddingBottom: insets.bottom + space.pause }}>
      <ZoomTarget style={{ height: 440 }}>
        <Image source={img(event.image)} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} contentFit="cover" transition={200} />
        <LinearGradient colors={scrim} locations={[0.4, 0.7, 1]} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />
        <View className="flex-1 justify-end gap-stack px-inset pb-inset" style={readable}>
          <Text className="font-body text-[15px] font-head text-foreground/80">{event.category}</Text>
          <Text accessibilityRole="header" className="text-[34px] font-headb leading-[40px] text-foreground">{event.title}</Text>
        </View>
      </ZoomTarget>

      <View className="gap-item px-inset pt-inset" style={readable}>
        <Fact symbol="calendar">{event.time && event.date ? `${dayLabel(event.date)} at ${event.time}` : dayLabel(event.date)}</Fact>
        <Fact symbol="mappin">{place}</Fact>
        {event.host ? <Fact symbol="person.3">Hosted by {event.host}</Fact> : null}
        {event.description ? <Text className="pt-stack font-body text-[17px] leading-[24px] text-foreground">{event.description}</Text> : null}
      </View>

      <View className="gap-item px-inset pt-group" style={readable}>
        {event.locked ? (
          <View className="flex-row items-center gap-item rounded-card bg-card p-inset">
            <SymbolView {...symbolProps("lock.fill")} size={24} tintColor={c.primary} />
            <View className="flex-1 gap-inline">
              <Text className="font-body text-[17px] font-headb leading-[22px] text-foreground">Players Circle members only</Text>
              <Text className="font-body text-[15px] leading-[20px] text-muted-foreground">Membership opens when FanCircle accounts are connected.</Text>
            </View>
          </View>
        ) : (
          <GlassButton
            label={isGoing ? "You're going · Tap to cancel" : "I'm going"}
            prominent={!isGoing}
            fullWidth
            onPress={() => {
              success();
              toggleGoing(event.id);
              toast.show({ message: isGoing ? "Removed from My Events" : "Added to My Events", action: { label: "Undo", onPress: () => toggleGoing(event.id) } });
            }}
          />
        )}
        <Text className="font-body text-[13px] leading-[18px] text-muted-foreground">
          {event.locked ? event.status : "Sample event. Saying you're going keeps it on this phone; no booking is made and no one is contacted."}
        </Text>
      </View>
    </ScrollView>
  );
}
