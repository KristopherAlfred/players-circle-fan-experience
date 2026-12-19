import { useMemo, useRef, useState } from "react";
import { FlatList, ScrollView, Text, View } from "react-native";
import { Pressable } from "@/components/fc/Press";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EventCard, glass, Icon, Screen, SectionTitle, useBarHeight } from "@/components/fc/parts";
import { dayKey, dayLabel, EVENTS } from "@/lib/content";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { useSession } from "@/lib/session";
import { space } from "@/lib/theme";
import { cn } from "@/lib/utils";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const TILE = 60;

/** The website's Event Calendar: a strip of days that have events, the chosen day's events, then the ones still waiting on a date. */
export default function CalendarScreen() {
  const insets = useSafeAreaInsets();
  const bar = useBarHeight();
  const { going } = useSession();
  const dates = useMemo(() => [...new Set(EVENTS.flatMap((e) => (e.date ? [e.date] : [])))].sort(), []);
  const first = useMemo(() => dates.find((d) => d >= dayKey(new Date())) ?? dates[dates.length - 1] ?? "", [dates]);
  const [selected, setSelected] = useState(first);
  const index = Math.max(0, dates.indexOf(selected));
  const strip = useRef<FlatList<string>>(null);
  const events = EVENTS.filter((e) => e.date === selected);
  const pending = EVENTS.filter((e) => !e.date);
  const mine = new Set(EVENTS.filter((e) => going.includes(e.id) && e.date).map((e) => e.date));

  const pick = (date: string) => {
    tick();
    setSelected(date);
    strip.current?.scrollToIndex({ index: Math.max(0, dates.indexOf(date)), viewPosition: 0.5, animated: true });
  };

  return (
    <Screen back>
      <ScrollView className="flex-1" contentContainerStyle={[readable, { paddingTop: bar + space.inset, paddingBottom: insets.bottom + space.pause }]}>
        <View className="gap-inline px-inset pb-inset">
          <Text className="font-bodym text-[10px] uppercase text-foreground/80" style={{ letterSpacing: 1 }}>Discover</Text>
          <Text accessibilityRole="header" className="font-headb text-[26px] leading-[32px] text-foreground">Event Calendar</Text>
          <Text className="font-body text-[11px] text-foreground/70">Sample events and previews · dates and availability are not live</Text>
        </View>

        <FlatList
          ref={strip}
          horizontal
          data={dates}
          keyExtractor={(d) => d}
          initialScrollIndex={Math.max(0, index - 2)}
          getItemLayout={(_, i) => ({ length: TILE + space.stack, offset: (TILE + space.stack) * i, index: i })}
          showsHorizontalScrollIndicator={false}
          accessibilityLabel="Choose an event date"
          contentContainerStyle={{ paddingHorizontal: space.inset, gap: space.stack }}
          renderItem={({ item }) => {
            const [y, m, d] = item.split("-").map(Number);
            const count = EVENTS.filter((e) => e.date === item).length;
            const on = item === selected;
            return (
              <Pressable dark={on} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${dayLabel(item)}, ${count} ${count === 1 ? "event" : "events"}${mine.has(item) ? ", you are going" : ""}`} onPress={() => pick(item)} className={cn("h-[92px] items-center justify-center gap-inline rounded-card active:opacity-70", on ? "border border-primary bg-primary" : glass)} style={{ width: TILE }}>
                <Text className="font-bodym text-[10px] uppercase text-foreground/80">{DAYS[new Date(y, m - 1, d).getDay()]}</Text>
                <Text className="font-headb text-[20px] leading-[24px] text-foreground">{d}</Text>
                <Text className="font-body text-[10px] text-foreground/80">{MONTHS[m - 1]}</Text>
                <View className="flex-row items-center gap-inline">
                  <Text className="font-bodys text-[10px] text-foreground">{count}</Text>
                  {mine.has(item) ? <View className={cn("h-[6px] w-[6px] rounded-full", on ? "bg-foreground" : "bg-primary")} /> : null}
                </View>
              </Pressable>
            );
          }}
        />

        <View className="flex-row items-center gap-item px-inset pt-margin">
          <Pressable accessibilityRole="button" accessibilityLabel="Previous event date" disabled={index === 0} onPress={() => pick(dates[index - 1])} className={cn("h-[44px] w-[44px] items-center justify-center rounded-full active:opacity-70", glass, index === 0 ? "opacity-40" : "")}>
            <Icon sf="chevron.left" size={18} />
          </Pressable>
          <View className="flex-1 items-center">
            <Text className="font-bodym text-[10px] uppercase text-muted-foreground" style={{ letterSpacing: 1.4 }}>Selected day</Text>
            <Text accessibilityRole="header" className="font-head text-[17px] leading-[22px] text-foreground">{dayLabel(selected || null)}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Next event date" disabled={index >= dates.length - 1} onPress={() => pick(dates[index + 1])} className={cn("h-[44px] w-[44px] items-center justify-center rounded-full active:opacity-70", glass, index >= dates.length - 1 ? "opacity-40" : "")}>
            <Icon sf="chevron.right" size={18} />
          </Pressable>
        </View>

        <View className="gap-item px-inset pt-inset">
          {events.map((e) => <EventCard key={e.id} event={e} />)}
        </View>

        {pending.length ? (
          <View className="pt-group">
            <SectionTitle>Date pending</SectionTitle>
            <Text className="px-inset pb-item font-body text-[12px] text-foreground/70">These previews have no confirmed or suggested date.</Text>
            <View className="gap-item px-inset">
              {pending.map((e) => <EventCard key={e.id} event={e} />)}
            </View>
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}
