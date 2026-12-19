import { Link } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from "react-native";
import { Pressable } from "@/components/fc/Press";

import { JoinButton } from "@/components/fc/JoinButton";
import { Tilt } from "@/components/fc/Tilt";
import { Chip, glass, Icon, Logo, Screen, useTabPadding } from "@/components/fc/parts";
import { LEAGUES, searchTeams } from "@/lib/content";
import { readable } from "@/lib/layout";
import { useSession } from "@/lib/session";
import { space, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

const FILTERS = ["Explore", "My Circles", ...LEAGUES.filter((l) => l !== "All")];

export default function CirclesScreen() {
  const c = useThemeColors();
  const pad = useTabPadding();
  const { circles } = useSession();
  const [filter, setFilter] = useState("Explore");
  const [text, setText] = useState("");

  const teams = useMemo(() => {
    const league = filter === "Explore" || filter === "My Circles" ? "All" : filter;
    const found = searchTeams(league, text);
    return filter === "My Circles" ? found.filter((t) => circles.includes(t.id)) : found;
  }, [filter, text, circles]);

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <FlatList
          className="flex-1"
          keyboardShouldPersistTaps="handled"
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={9}
          data={teams}
          keyExtractor={(t) => t.id}
          contentContainerStyle={[pad, readable, { gap: space.stack }]}
          renderItem={({ item }) => (
            <View className="mx-inset">
            <Tilt radius={22} max={5}>
            <View className={cn("flex-row items-center gap-item rounded-[22px] p-stack", glass)}>
              <Link href={`/team/${item.id}`} asChild>
                <Pressable accessibilityRole="link" accessibilityLabel={`${item.name}, ${item.place}`} className="min-h-[56px] flex-1 flex-row items-center gap-item active:opacity-70">
                  <Logo uri={item.logo} size={56} square />
                  <View className="flex-1">
                    <Text className="font-head text-[14px] leading-[20px] text-foreground">{item.name}</Text>
                    <Text className="font-body text-[11px] text-foreground/70">{item.league} · {item.place} · Free</Text>
                  </View>
                </Pressable>
              </Link>
              <JoinButton teamId={item.id} name={item.name} />
            </View>
            </Tilt>
            </View>
          )}
          ListHeaderComponent={
            <View className="gap-inset pb-stack">
              <Text accessibilityRole="header" className="px-inset font-headb text-[28px] leading-[34px] text-foreground" style={{ letterSpacing: -0.6 }}>Communities</Text>
              <View className={cn("mx-inset min-h-[48px] flex-row items-center gap-item rounded-full px-inset", glass)}>
                <Icon sf="magnifyingglass" size={18} color={c.mutedForeground} />
                <TextInput
                  value={text}
                  onChangeText={setText}
                  placeholder="Search circles or teams"
                  placeholderTextColor={c.mutedForeground}
                  returnKeyType="search"
                  autoCorrect={false}
                  accessibilityLabel="Search teams"
                  className="min-h-[44px] flex-1 font-body text-[15px] text-foreground"
                />
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: space.inset, gap: space.stack }}>
                {FILTERS.map((f) => <Chip key={f} label={f} selected={f === filter} onPress={() => setFilter(f)} />)}
              </ScrollView>
            </View>
          }
          ListEmptyComponent={
            <Text className="px-inset font-body text-[15px] leading-[22px] text-muted-foreground">
              {text.trim() ? `No team matches "${text.trim()}".` : "Circles you join appear here. Open Explore to join one."}
            </Text>
          }
        />
      </KeyboardAvoidingView>
    </Screen>
  );
}
