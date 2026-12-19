import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Link, router } from "expo-router";
import { SymbolView } from "expo-symbols";
import type { ReactNode } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { useToast } from "@/components/ui/Toast";
import { ZoomLink } from "@/components/ui/ZoomLink";
import { dayLabel, type FanEvent, FAN, HOME, img } from "@/lib/content";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

import { Tilt } from "./Tilt";

type Sf = Parameters<typeof symbolProps>[0];
type Md = NonNullable<Parameters<typeof symbolProps>[1]>["android"];

// The dark that lifts a title off its photograph.
export const scrim = ["transparent", "rgba(9,9,11,0.55)", "rgba(9,9,11,0.94)"] as const;
const fill = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const;
/** The website's glass surface: a faint light fill inside a thin bright rim. */
export const glass = "border border-foreground/15 bg-foreground/5";

/** Bottom room a tab's scrolling content needs; iPhone's tab bar insets it natively. */
export function useTabPadding() {
  const clearance = useTabBarClearance();
  return { paddingTop: space.inset, paddingBottom: (Platform.OS === "web" ? clearance : 0) + space.group };
}

export function Icon({ sf, md, size = 20, color }: { sf: Sf; md?: Md; size?: number; color?: string }) {
  const c = useThemeColors();
  return <SymbolView {...symbolProps(sf, { android: md })} size={size} tintColor={color ?? c.foreground} />;
}

/** A tab screen as the website draws it: red-lit black ground under a fixed bar with the fan, the logo and alerts. */
export function Screen({ children, back }: { children: ReactNode; search?: boolean; back?: boolean }) {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  return (
    <View className="flex-1 bg-background">
      <LinearGradient
        pointerEvents="none"
        colors={["rgba(110,18,22,0.55)", "rgba(110,18,22,0)", "rgba(110,18,22,0)", "rgba(110,18,22,0.22)"]}
        locations={[0, 0.3, 0.7, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.35, y: 1 }}
        style={fill}
      />
      <View className="flex-row items-center justify-between border-b-hairline border-foreground/10 bg-background/80 px-inset pb-stack" style={{ paddingTop: insets.top + space.stack }}>
        {back ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} className={cn("h-[44px] w-[44px] items-center justify-center rounded-full active:opacity-70", glass)}>
            <Icon sf="arrow.left" size={20} />
          </Pressable>
        ) : (
          <Link href="/profile" asChild>
            <Pressable accessibilityRole="link" accessibilityLabel="Your profile" className="h-[44px] w-[44px] items-center justify-center rounded-full border-2 border-primary active:opacity-70">
              <Image source={img(FAN.avatar)} style={{ width: 36, height: 36, borderRadius: 18 }} contentFit="cover" />
            </Pressable>
          </Link>
        )}
        <View pointerEvents="none" className="items-center" style={{ position: "absolute", left: 0, right: 0, bottom: space.stack + 8 }}>
          <Image source={img(HOME.logo)} style={{ width: 124, height: 28 }} contentFit="contain" accessibilityLabel="FanCircle" />
        </View>
        <View className="flex-row gap-stack">
          <Pressable accessibilityRole="button" accessibilityLabel="Notifications" onPress={() => toast.show({ message: "No live notifications yet. Account connection is pending." })} className="h-[44px] w-[44px] items-center justify-center rounded-full active:opacity-70">
            <Icon sf="bell" md="notifications" size={20} />
            <View pointerEvents="none" className="absolute right-[11px] top-[11px] h-[7px] w-[7px] rounded-full bg-primary" />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Search FanCircle" onPress={() => router.navigate("/discover")} className="h-[44px] w-[44px] items-center justify-center rounded-full active:opacity-70">
            <Icon sf="magnifyingglass" size={20} />
          </Pressable>
        </View>
      </View>
      {children}
    </View>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: { label: string; onPress: () => void } }) {
  return (
    <View className="flex-row items-center justify-between px-inset pb-item">
      <Text accessibilityRole="header" className="flex-1 font-head text-[17px] leading-[22px] text-foreground">
        {children}
      </Text>
      {action ? (
        <Pressable accessibilityRole="button" onPress={action.onPress} className="min-h-[44px] flex-row items-center gap-inline active:opacity-70">
          <Text className="font-bodym text-[13px] text-foreground/80">{action.label}</Text>
          <Icon sf="arrow.right" size={14} />
        </Pressable>
      ) : null}
    </View>
  );
}

/** The website's glass pills: red when selected. */
export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      className={cn("min-h-[44px] items-center justify-center rounded-full px-inset active:opacity-70", selected ? "border border-primary bg-primary" : glass)}
    >
      <Text className="font-bodys text-[13px] text-foreground">{label}</Text>
    </Pressable>
  );
}

/** A category tile with its icon above its name, as in the website's Discover row. */
export function Tile({ label, sf, md, selected, onPress }: { label: string; sf: Sf; md?: Md; selected?: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      className={cn("h-[64px] min-w-[72px] items-center justify-center gap-inline rounded-control px-item active:opacity-70", selected ? "border border-primary bg-primary/90" : glass)}
    >
      <Icon sf={sf} md={md} size={20} />
      <Text className="font-bodym text-[11px] text-foreground" numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

export function Logo({ uri, size = 44, square }: { uri?: string | null; size?: number; square?: boolean }) {
  return (
    <View className={cn("items-center justify-center bg-foreground/10", square ? "rounded-control" : "rounded-full")} style={{ width: size, height: size }}>
      <Image source={img(uri)} style={{ width: size * 0.72, height: size * 0.72 }} contentFit="contain" transition={200} />
    </View>
  );
}

export function Fact({ symbol, android, children }: { symbol: Sf; android?: Md; children: ReactNode }) {
  const c = useThemeColors();
  return (
    <View className="flex-row items-center gap-item">
      <Icon sf={symbol} md={android} color={c.mutedForeground} />
      <Text className="flex-1 font-body text-[15px] leading-[22px] text-foreground">{children}</Text>
    </View>
  );
}

/** The website's photo event card: small capital category, light title and date on the picture, city along the bottom. */
export function EventCard({ event, width }: { event: FanEvent; width?: number }) {
  const when = event.time && event.date ? `${dayLabel(event.date)} · ${event.time}` : dayLabel(event.date);
  return (
    <ZoomLink href={`/event/${event.id}`} accessibilityLabel={`${event.title}, ${when}, ${event.city}`} style={{ width }}>
      <Tilt>
      <View className="overflow-hidden rounded-card border border-foreground/15 bg-card" style={{ height: 220 }}>
        <Image source={img(event.image)} style={fill} contentFit="cover" transition={200} />
        <LinearGradient colors={["rgba(9,9,11,0.82)", "rgba(9,9,11,0.15)", "rgba(9,9,11,0.9)"]} locations={[0, 0.5, 1]} style={fill} />
        <View className="flex-1 justify-between p-inset">
          <View className="flex-row items-start gap-item">
            <View className="flex-1 gap-inline">
              <Text className="font-bodys text-[10px] uppercase text-foreground/80" style={{ letterSpacing: 1.6 }}>{event.category}</Text>
              <Text className="font-headr text-[19px] leading-[24px] text-foreground" numberOfLines={2}>{event.title}</Text>
              <Text className="font-body text-[12px] text-foreground/80">{when}</Text>
            </View>
            {event.locked ? (
              <View className="h-[32px] w-[32px] items-center justify-center rounded-full bg-background/70">
                <Icon sf="lock.fill" size={16} />
              </View>
            ) : event.logo ? (
              <Logo uri={event.logo} size={36} />
            ) : null}
          </View>
          <View className="flex-row items-center gap-inline">
            <Icon sf="mappin" size={14} />
            <Text className="font-bodys text-[12px] text-foreground" numberOfLines={1}>{event.venue && event.venue !== "Venue pending" ? `${event.venue} · ${event.city}` : event.city}</Text>
            <Text className="flex-1 text-right font-body text-[11px] text-foreground/70" numberOfLines={1}>{event.locked ? "Members only" : "Sample event"}</Text>
          </View>
        </View>
      </View>
      </Tilt>
    </ZoomLink>
  );
}
