import { Dark } from "@/components/fc/Dark";
import { useParams } from "@/lib/params";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import type { ReactNode } from "react";
import { ScrollView, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyState } from "@/components/native";
import { glass, Icon, Screen, scrim } from "@/components/fc/parts";
import { DealCard } from "@/components/fc/Deals";
import { GlassButton } from "@/components/ui/GlassButton";
import { useToast } from "@/components/ui/Toast";
import { ZoomTarget } from "@/components/ui/ZoomLink";
import { dayLabel, eventById, img } from "@/lib/content";
import { offerForParty, today } from "@/lib/deals";
import { success } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { useEntrance } from "@/lib/motion";
import { useSession } from "@/lib/session";
import { space, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

type Sf = Parameters<typeof Icon>[0]["sf"];
const fill = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const;
const DOTS = 24;

function Pill({ sf, children }: { sf: Sf; children: ReactNode }) {
  return (
    <View className={cn("min-h-[32px] flex-row items-center gap-inline rounded-full px-item", glass)}>
      <Icon sf={sf} size={14} />
      <Text className="font-bodym text-[11px] text-foreground">{children}</Text>
    </View>
  );
}

function Detail({ sf, title, value, pending }: { sf: Sf; title: string; value: string; pending?: boolean }) {
  return (
    <View className={cn("flex-1 items-center gap-inline rounded-card px-stack py-inset", glass)}>
      <View className="h-[40px] w-[40px] items-center justify-center rounded-full border border-edge-15 bg-pane-5">
        <Icon sf={sf} size={18} />
      </View>
      <Text className="pt-inline text-center font-bodys text-[11px] text-foreground">{title}</Text>
      <Text className={cn("text-center font-body text-[10px]", pending ? "text-primary" : "text-muted-foreground")}>{value}</Text>
    </View>
  );
}

/** The website's seat panel. `rsvps` adds this fan's own "going" to the sample numbers; none of them is a booking. */
function Capacity({ reserved, rsvps }: { reserved: number; rsvps: number }) {
  const lit = Math.round(DOTS * Math.min(1, reserved > 0 ? rsvps / reserved : 0));
  const cells = [
    { label: "Reserved seats", value: reserved },
    { label: "RSVPs", value: rsvps },
    { label: "Spots left", value: Math.max(0, reserved - rsvps), red: true },
  ];
  return (
    <View className="gap-stack">
      <View className={cn("gap-inset rounded-card p-inset", glass)}>
        <View className="flex-row">
          {cells.map((cell, i) => (
            <View key={cell.label} className={cn("flex-1 items-center gap-inline", i ? "border-l-hairline border-edge-15" : "")}>
              <Text className={cn("font-headr text-[38px] leading-[44px]", cell.red ? "text-primary" : "text-foreground")}>{cell.value}</Text>
              <Text className="font-bodym text-[9px] uppercase text-muted-foreground" style={{ letterSpacing: 1.4 }}>{cell.label}</Text>
            </View>
          ))}
        </View>
        <View className="flex-row justify-between" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {Array.from({ length: DOTS }, (_, i) => (
            <View key={i} className={cn("h-[8px] w-[8px] rounded-full", i < lit ? "bg-primary" : "bg-foreground/20")} />
          ))}
        </View>
      </View>
      <Text className="text-center font-body text-[11px] italic text-muted-foreground">Illustrative demo only. Not a live RSVP or confirmed booking.</Text>
    </View>
  );
}

export default function EventScreen() {
  const { id } = useParams<{ id: string }>();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const enter = useEntrance("event");
  const { going, toggleGoing } = useSession();
  const event = eventById(String(id));

  if (!event) {
    return (
      <Screen back>
        <ZoomTarget style={{ flex: 1 }}>
          <EmptyState title="This event isn't available" description="It may have moved. Go back to see what's on." />
        </ZoomTarget>
      </Screen>
    );
  }
  const isGoing = going.includes(event.id);
  const offer = event.isWatchParty ? offerForParty(event.id, today()) : undefined;
  const hasVenue = !!event.venue && event.venue !== "Venue pending";
  const when = event.date ? (event.time ? `${dayLabel(event.date)} at ${event.time}` : dayLabel(event.date)) : "Game date & time pending";

  return (
    <Screen back>
      <ScrollView className="flex-1" contentInsetAdjustmentBehavior="never" contentContainerStyle={{ paddingBottom: insets.bottom + space.pause }}>
        <ZoomTarget style={{ height: 360 }}>
          <Image cachePolicy="memory-disk" source={img(event.image)} style={fill} contentFit="cover" transition={200} />
          <LinearGradient colors={scrim} locations={[0.25, 0.65, 1]} style={fill} />
          <Dark className="flex-1 justify-end gap-item px-inset pb-group" style={readable}>
            <View className="flex-row items-end gap-item">
              <View className="flex-1 gap-item">
                <View className="min-h-[28px] flex-row items-center gap-inline self-start rounded-full bg-primary px-item">
                  <Icon sf={event.locked ? "lock.fill" : event.isWatchParty ? "tv" : "calendar"} size={12} />
                  <Text className="font-bodys text-[10px] uppercase text-primary-foreground" style={{ letterSpacing: 1.2 }}>{event.category}</Text>
                </View>
                <Text accessibilityRole="header" className="font-headi text-[30px] leading-[35px] text-foreground">{event.title}</Text>
              </View>
              {event.logo ? <Image cachePolicy="memory-disk" source={img(event.logo)} style={{ width: 96, height: 96 }} contentFit="contain" transition={200} /> : null}
            </View>
            <View className="flex-row flex-wrap gap-stack">
              <Pill sf="mappin">{hasVenue ? `${event.venue}, ${event.city}` : event.city}</Pill>
              <Pill sf="calendar">{when}</Pill>
              {event.host ? <Pill sf="person.2">Hosted by {event.host}</Pill> : null}
            </View>
          </Dark>
        </ZoomTarget>

        {/* The website's sheet: it rises over the photograph with a grab line on top. */}
        <Animated.View entering={enter(0)}>
        <View className="-mt-item gap-inset rounded-t-[28px] border-t border-edge-15 bg-background/90 px-inset pt-item" style={readable}>
          <View className="h-[4px] w-[40px] self-center rounded-full bg-foreground/30" />
          {event.reserved ? <Capacity reserved={event.reserved} rsvps={(event.rsvps ?? 0) + (isGoing ? 1 : 0)} /> : null}

          {event.isWatchParty && !hasVenue ? (
            <View className={cn("flex-row items-center gap-item rounded-card p-inset", glass)}>
              <View className="h-[44px] w-[44px] items-center justify-center rounded-full border border-primary/40 bg-primary/10">
                <Icon sf="calendar" size={20} color={c.primary} />
              </View>
              <View className="flex-1 gap-inline">
                <Text className="font-head text-[15px] text-foreground">Booking Pending</Text>
                <Text className="font-body text-[12px] leading-[17px] text-muted-foreground">Venue not yet confirmed. We're finalizing the venue and details for this watch party.</Text>
              </View>
            </View>
          ) : null}

          {event.isWatchParty ? (
            <View className="flex-row gap-stack">
              <Detail sf="tv" title="Game Audio" value={event.sound ?? "To be agreed"} />
              <Detail sf="mappin" title="Venue Terms" value="To be finalized" />
              <Detail sf="lock.fill" title="Venue Status" value={hasVenue ? "Sample venue" : "Approval Pending"} pending={!hasVenue} />
            </View>
          ) : null}

          {event.description ? <Text className="font-body text-[15px] leading-[22px] text-foreground">{event.description}</Text> : null}

          {event.locked ? (
            <View className={cn("flex-row items-center gap-item rounded-card p-inset", glass)}>
              <Icon sf="lock.fill" size={24} color={c.primary} />
              <View className="flex-1 gap-inline">
                <Text className="font-head text-[15px] text-foreground">Players Circle members only</Text>
                <Text className="font-body text-[12px] leading-[17px] text-muted-foreground">Membership opens when FanCircle accounts are connected.</Text>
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
          {offer ? (
            <View className="gap-stack">
              <Text accessibilityRole="header" className="font-head text-[15px] text-foreground">Watch party offer</Text>
              <DealCard offer={offer} day={today()} />
            </View>
          ) : null}
          <Text className="font-body text-[12px] leading-[17px] text-muted-foreground">
            {event.locked ? event.status : "Sample event. Saying you're going keeps it on this phone; no booking is made and no one is contacted."}
          </Text>
        </View>
        </Animated.View>
      </ScrollView>
    </Screen>
  );
}
