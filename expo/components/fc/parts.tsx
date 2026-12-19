import { Dark } from "./Dark";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Link, router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Bell, Search } from "lucide-react-native";
import type { ReactNode } from "react";
import { Platform, Text, View } from "react-native";
import { Pressable } from "@/components/fc/Press";
import { go } from "@/lib/go";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { useToast } from "@/components/ui/Toast";
import { ZoomLink } from "@/components/ui/ZoomLink";
import { dayLabel, type FanEvent, FAN, HOME, img } from "@/lib/content";
import { symbolProps } from "@/lib/symbols";
import { space, tone, useStageGlass, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

import { PeekHost } from "./PeekHost";
import { Tilt } from "./Tilt";

type Sf = Parameters<typeof symbolProps>[0];
type Md = NonNullable<Parameters<typeof symbolProps>[1]>["android"];

// The dark that lifts a title off its photograph.
export const scrim = ["transparent", "rgba(9,9,11,0.55)", "rgba(9,9,11,0.94)"] as const;
const fill = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const;
/** The website's glass surface: a faint light fill inside a thin bright rim. */
export const glass = "border border-edge-15 bg-pane-5";
// Round glass for the bar's buttons, readable over a photograph.
const barGlass = "border border-edge-15 bg-background/55";

const BAR = 44;
/** Height of the clear top bar that floats over every screen; a scrolling page starts below it and passes under it. */
export function useBarHeight() {
  return useSafeAreaInsets().top + space.stack * 2 + BAR;
}

/** Home's bar, with the website's own measurements: 66px under the status area, its controls centred 34px down. */
export const HOME_BAR = 66;
export function useHomeBarHeight() {
  return useSafeAreaInsets().top + HOME_BAR;
}

/** Top and bottom room a tab's scrolling content needs; iPhone's tab bar insets it natively. */
export function useTabPadding() {
  const clearance = useTabBarClearance();
  const bar = useBarHeight();
  return { paddingTop: bar + space.inline, paddingBottom: (Platform.OS === "web" ? clearance : 0) + space.group };
}

export function Icon({ sf, md, size = 20, color }: { sf: Sf; md?: Md; size?: number; color?: string }) {
  const c = useThemeColors();
  return <SymbolView {...symbolProps(sf, { android: md })} size={size} tintColor={color ?? c.foreground} />;
}

/**
 * A screen as the website draws it: red-lit ground (black in the dark look, pale grey in the light one) filling the whole display, with the fan, the logo and alerts
 * floating over it. The bar has no box of its own: the page shows through and scrolls under it, as in Instagram.
 */
export function Screen({ children, back, search, home }: { children: ReactNode; search?: boolean; back?: boolean; /** Home: the website's Home header, size for size. */ home?: boolean }) {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const bar = useBarHeight();
  const stageGlass = useStageGlass();
  const logo = img(stageGlass.logo === "logoDark" ? HOME.logoDark : HOME.logo);
  return (
    <View className="flex-1 bg-background">
      {home ? (
        <>
          <LinearGradient pointerEvents="none" colors={stageGlass.backdrop} locations={stageGlass.backdropAt} style={fill} />
        </>
      ) : null}
      <LinearGradient
        pointerEvents="none"
        colors={home ? [tone.none, tone.none, tone.none, tone.none] : stageGlass.wash}
        locations={[0, 0.3, 0.7, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.35, y: 1 }}
        style={fill}
      />
      {children}
      <PeekHost />
      {/* A soft shade keeps the bar readable over whatever scrolls beneath; it has no edge. */}
      <LinearGradient pointerEvents="none" colors={stageGlass.barShade} locations={[0, 0.55, 1]} style={{ position: "absolute", top: 0, left: 0, right: 0, height: bar + 26 }} />
      {home ? (
        <View pointerEvents="box-none" style={{ position: "absolute", top: 0, left: 0, right: 0, height: insets.top + HOME_BAR }}>
          <View pointerEvents="none" className="items-center" style={{ position: "absolute", left: 0, right: 0, top: insets.top + 20.5 }}>
            <Image cachePolicy="memory-disk" source={logo} style={{ width: 116, height: 31 }} contentFit="contain" accessibilityLabel="FanCircle" />
          </View>
          <Link href="/profile" asChild>
            <Pressable accessibilityRole="link" accessibilityLabel="Your profile" hitSlop={4} className="items-center justify-center rounded-full bg-primary active:opacity-70" style={{ position: "absolute", left: 15, top: insets.top + 13, width: 42, height: 42, boxShadow: stageGlass.avatarGlow }}>
              <Image cachePolicy="memory-disk" source={img(FAN.avatar)} style={{ width: 38, height: 38, borderRadius: 19 }} contentFit="cover" />
            </Pressable>
          </Link>
          <View className="flex-row" style={{ position: "absolute", right: 13, top: insets.top + 17.5, gap: 8 }}>
            <Pressable accessibilityRole="button" accessibilityLabel="Notifications" hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }} onPress={() => toast.show({ message: "No live notifications yet. Account connection is pending." })} className="items-center justify-center active:opacity-70" style={{ width: 33, height: 33, borderRadius: 12, borderWidth: 1, borderColor: stageGlass.edge, backgroundColor: stageGlass.button, boxShadow: stageGlass.buttonShadow }}>
              <Bell size={16} color={stageGlass.ink} />
              <View pointerEvents="none" className="absolute right-[4px] top-[4px] h-[6px] w-[6px] rounded-full bg-primary" />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Search FanCircle" hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }} onPress={go("/discover")} className="items-center justify-center active:opacity-70" style={{ width: 33, height: 33, borderRadius: 12, borderWidth: 1, borderColor: stageGlass.edge, backgroundColor: stageGlass.button, boxShadow: stageGlass.buttonShadow }}>
              <Search size={16} color={stageGlass.ink} />
            </Pressable>
          </View>
        </View>
      ) : (
      <View pointerEvents="box-none" className="flex-row items-center justify-between px-inset pb-stack" style={{ position: "absolute", top: 0, left: 0, right: 0, paddingTop: insets.top + space.stack }}>
        {back ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} className={cn("h-[44px] w-[44px] items-center justify-center rounded-full active:opacity-70", barGlass)}>
            <Icon sf="arrow.left" size={20} />
          </Pressable>
        ) : (
          <Link href="/profile" asChild>
            <Pressable accessibilityRole="link" accessibilityLabel="Your profile" className="h-[44px] w-[44px] items-center justify-center rounded-full border-2 border-primary bg-primary/25 active:opacity-70">
              <Image cachePolicy="memory-disk" source={img(FAN.avatar)} style={{ width: 36, height: 36, borderRadius: 18 }} contentFit="cover" />
            </Pressable>
          </Link>
        )}
        <View pointerEvents="none" className="items-center" style={{ position: "absolute", left: 0, right: 0, bottom: space.stack + 8 }}>
          <Image cachePolicy="memory-disk" source={logo} style={{ width: 124, height: 28 }} contentFit="contain" accessibilityLabel="FanCircle" />
        </View>
        <View className="flex-row gap-stack">
          <Pressable accessibilityRole="button" accessibilityLabel="Notifications" onPress={() => toast.show({ message: "No live notifications yet. Account connection is pending." })} className={cn("h-[44px] w-[44px] items-center justify-center rounded-full active:opacity-70", barGlass)}>
            <Icon sf="bell" md="notifications" size={19} />
            <View pointerEvents="none" className="absolute right-[10px] top-[9px] h-[7px] w-[7px] rounded-full bg-primary" />
          </Pressable>
          {search ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Search FanCircle" onPress={go("/discover")} className={cn("h-[44px] w-[44px] items-center justify-center rounded-full active:opacity-70", barGlass)}>
              <Icon sf="magnifyingglass" size={19} />
            </Pressable>
          ) : null}
        </View>
      </View>
      )}
    </View>
  );
}

export function SectionTitle({ children, action, live, note, compact }: { children: ReactNode; action?: { label: string; onPress: () => void }; live?: boolean; note?: string; /** Home's smaller headings. */ compact?: boolean }) {
  return (
    <View className={compact ? "pb-stack pl-[15px] pr-inset" : "px-inset pb-stack"}>
      <View className={cn("flex-row items-center justify-between", compact ? "min-h-[19px]" : "min-h-[28px]")}>
        <View className="flex-1 flex-row items-center gap-stack">
          {live ? <View className="h-[7px] w-[7px] rounded-full bg-primary" /> : null}
          <Text accessibilityRole="header" className={cn("font-head text-foreground", compact ? "text-[14.5px] leading-[18px]" : "text-[16px] leading-[21px]")} style={{ letterSpacing: compact ? 0 : -0.2 }}>
            {children}
          </Text>
        </View>
        {action ? (
          <Pressable accessibilityRole="button" onPress={action.onPress} hitSlop={14} className="min-h-[19px] flex-row items-center gap-inline active:opacity-70">
            <Text className={cn("font-body text-foreground/85", compact ? "text-[9.6px]" : "text-[11.5px]")}>{action.label}</Text>
            <Icon sf="chevron.right" size={compact ? 9 : 11} />
          </Pressable>
        ) : null}
      </View>
      {note ? <Text className="font-body text-[10.5px] leading-[15px] text-foreground/60">{note}</Text> : null}
    </View>
  );
}

/** The website's two-weight section heading ("Game Day **Deals**") with its quiet note. */
export function Heading({ lead, bold, note }: { lead: string; bold?: string; note?: string }) {
  return (
    <View className="px-[18px] pb-[10px]">
      <Text accessibilityRole="header" className="font-body text-[18px] leading-[22px] text-foreground" style={{ letterSpacing: -0.4 }}>
        {lead}{bold ? <Text className="font-bodys"> {bold}</Text> : null}
      </Text>
      {note ? <Text className="font-body text-[10px] leading-[15px] text-foreground/60">{note}</Text> : null}
    </View>
  );
}

/** The website's glass pills: red when selected. */
export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable dark={selected}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      className={cn("min-h-[44px] items-center justify-center rounded-full px-inset active:opacity-70", selected ? "border border-primary bg-primary" : glass)}
    >
      <Text className="font-bodys text-[13px] text-foreground">{label}</Text>
    </Pressable>
  );
}

/** A category tile with its icon above its name, as in the website's Discover row: clear glass, red when chosen. */
export function Tile({ label, sf, md, selected, onPress }: { label: string; sf: Sf; md?: Md; selected?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="tab" accessibilityState={{ selected: !!selected }} onPress={onPress} className="active:opacity-70">
      <Tilt radius={18} max={6}>
        <Dark when={!!selected} className={cn("h-[54px] min-w-[60px] items-center justify-center gap-[5px] overflow-hidden rounded-[18px] border px-[13px]", selected ? "border-primary" : "border-edge-20 bg-pane-5")}>
          {selected ? <LinearGradient colors={[tone.redTop, tone.redDeep]} style={fill} /> : <LinearGradient colors={[tone.shine, tone.none]} style={fill} />}
          <Icon sf={sf} md={md} size={18} />
          <Text className="font-bodym text-[10.5px] leading-[13px] text-foreground" numberOfLines={1}>{label}</Text>
        </Dark>
      </Tilt>
    </Pressable>
  );
}

export function Logo({ uri, size = 44, square }: { uri?: string | null; size?: number; square?: boolean }) {
  return (
    <View className={cn("items-center justify-center bg-pane-10", square ? "rounded-control" : "rounded-full")} style={{ width: size, height: size }}>
      <Image cachePolicy="memory-disk" source={img(uri)} style={{ width: size * 0.72, height: size * 0.72 }} contentFit="contain" transition={200} />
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
      <Tilt radius={26}>
      <Dark className="overflow-hidden rounded-[26px] border border-edge-20 bg-card" style={{ height: 198 }}>
        <Image cachePolicy="memory-disk" source={img(event.image)} style={fill} contentFit="cover" transition={200} />
        <LinearGradient colors={["rgba(9,9,11,0.82)", "rgba(9,9,11,0.15)", "rgba(9,9,11,0.9)"]} locations={[0, 0.5, 1]} style={fill} />
        <View className="flex-1 justify-between p-[18px]">
          <View className="flex-row items-start gap-item">
            <View className="flex-1 gap-inline">
              <Text className="font-bodys text-[10px] uppercase text-foreground/80" style={{ letterSpacing: 1.6 }}>{event.category}</Text>
              <Text className="font-headr text-[20px] leading-[24px] text-foreground" numberOfLines={2}>{event.title}</Text>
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
      </Dark>
      </Tilt>
    </ZoomLink>
  );
}
