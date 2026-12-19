import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { SymbolView } from "expo-symbols";
import type { ReactNode } from "react";
import { Platform, Pressable, Text, type TextProps, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { ZoomLink } from "@/components/ui/ZoomLink";
import { dayLabel, type FanEvent, img } from "@/lib/content";
import { symbolProps } from "@/lib/symbols";
import { radius, space, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

// The dark that lifts a title off its photograph.
export const scrim = ["transparent", "rgba(9,9,11,0.55)", "rgba(9,9,11,0.94)"] as const;

/** Edge padding of a tab's scrolling content: iPhone's tab bar insets it natively. */
export function useTabPadding() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  return {
    paddingTop: (Platform.OS === "ios" ? 0 : insets.top) + space.inset,
    paddingBottom: (Platform.OS === "web" ? clearance : 0) + space.group,
  };
}

/** The brand's editorial headline, one per screen. */
export function Display({ className, style, ...props }: TextProps) {
  return (
    <Text
      accessibilityRole="header"
      className={cn("text-foreground", className)}
      style={[{ fontFamily: "PlayfairDisplay_700Bold_Italic", fontSize: 34, lineHeight: 42 }, style]}
      {...props}
    />
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <Text accessibilityRole="header" className="px-margin pb-item text-[22px] font-bold text-foreground">
      {children}
    </Text>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      className={cn("min-h-[44px] items-center justify-center rounded-full px-4 active:opacity-70", selected ? "bg-primary" : "bg-secondary")}
    >
      <Text className={cn("text-[15px] font-semibold", selected ? "text-primary-foreground" : "text-foreground")}>{label}</Text>
    </Pressable>
  );
}

export function Logo({ uri, size = 44 }: { uri?: string | null; size?: number }) {
  return (
    <View className="items-center justify-center rounded-full bg-secondary" style={{ width: size, height: size }}>
      <Image source={img(uri)} style={{ width: size * 0.72, height: size * 0.72 }} contentFit="contain" transition={200} />
    </View>
  );
}

export function Fact({ symbol, android, children }: { symbol: Parameters<typeof symbolProps>[0]; android?: NonNullable<Parameters<typeof symbolProps>[1]>["android"]; children: ReactNode }) {
  const c = useThemeColors();
  return (
    <View className="flex-row items-center gap-item">
      <SymbolView {...symbolProps(symbol, { android })} size={20} tintColor={c.mutedForeground} />
      <Text className="flex-1 text-[17px] leading-[22px] text-foreground">{children}</Text>
    </View>
  );
}

/** A photo-led event card with its title on the picture; opens the event. */
export function EventCard({ event, width, tall }: { event: FanEvent; width?: number; tall?: boolean }) {
  const c = useThemeColors();
  const when = event.time && event.date ? `${dayLabel(event.date)} at ${event.time}` : dayLabel(event.date);
  return (
    <ZoomLink href={`/event/${event.id}`} accessibilityLabel={`${event.title}, ${when}, ${event.city}`} style={{ width }}>
      <View
        className="overflow-hidden border-hairline border-foreground/10 bg-card"
        style={{ borderRadius: radius.card, aspectRatio: tall ? 4 / 5 : 16 / 11 }}
      >
        <Image source={img(event.image)} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} contentFit="cover" transition={200} />
        <LinearGradient colors={scrim} locations={[0.3, 0.62, 1]} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />
        <View className="flex-1 justify-between p-inset">
          <View className="flex-row items-start justify-between">
            <View className="rounded-full bg-background/70 px-item py-inline">
              <Text className="text-[13px] font-semibold text-foreground">{event.category}</Text>
            </View>
            {event.locked ? (
              <View className="h-[32px] w-[32px] items-center justify-center rounded-full bg-background/70">
                <SymbolView {...symbolProps("lock.fill")} size={16} tintColor={c.foreground} />
              </View>
            ) : event.logo ? (
              <Logo uri={event.logo} size={36} />
            ) : null}
          </View>
          <View className="gap-inline">
            <Text className="text-[22px] font-bold leading-[26px] text-foreground" numberOfLines={2}>
              {event.title}
            </Text>
            <Text className="text-[15px] leading-[20px] text-foreground/80">{when}</Text>
            <Text className="text-[15px] leading-[20px] text-foreground/80">{event.venue && event.venue !== "Venue pending" ? `${event.venue}, ${event.city}` : event.city}</Text>
          </View>
        </View>
      </View>
    </ZoomLink>
  );
}
