import { Link } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";

import { JoinButton } from "@/components/fc/JoinButton";
import { Chip, Display, Logo, useTabPadding } from "@/components/fc/parts";
import { Input } from "@/components/ui/Input";
import { LEAGUES, searchTeams } from "@/lib/content";
import { readable } from "@/lib/layout";
import { useSession } from "@/lib/session";
import { space } from "@/lib/theme";

export default function CirclesScreen() {
  const pad = useTabPadding();
  const { circles } = useSession();
  const [league, setLeague] = useState<string>("All");
  const [text, setText] = useState("");

  // Joined circles lead the list.
  const teams = useMemo(() => {
    const found = searchTeams(league, text);
    return [...found.filter((t) => circles.includes(t.id)), ...found.filter((t) => !circles.includes(t.id))];
  }, [league, text, circles]);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <FlatList
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        data={teams}
        keyExtractor={(t) => t.id}
        contentContainerStyle={[pad, readable]}
        renderItem={({ item }) => (
          <View className="flex-row items-center gap-item px-margin">
            <Link href={`/team/${item.id}`} asChild>
              <Pressable accessibilityRole="link" accessibilityLabel={`${item.name}, ${item.place}`} className="min-h-[64px] flex-1 flex-row items-center gap-item active:opacity-70">
                <Logo uri={item.logo} />
                <View className="flex-1">
                  <Text className="text-[17px] font-semibold leading-[22px] text-foreground">{item.name}</Text>
                  <Text className="text-[15px] leading-[20px] text-muted-foreground">{item.place}</Text>
                </View>
              </Pressable>
            </Link>
            <JoinButton teamId={item.id} name={item.name} />
          </View>
        )}
        ItemSeparatorComponent={() => <View className="ml-[76px] mr-margin h-hairline bg-border" />}
        ListHeaderComponent={
          <View className="gap-inset pb-item">
            <Display className="px-margin">Circles</Display>
            <View className="px-margin">
              <Input value={text} onChangeText={setText} placeholder="Find a team" returnKeyType="search" autoCorrect={false} accessibilityLabel="Search teams" />
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: space.margin, gap: space.stack }}>
              {LEAGUES.map((l) => <Chip key={l} label={l} selected={l === league} onPress={() => setLeague(l)} />)}
            </ScrollView>
          </View>
        }
        ListEmptyComponent={<Text className="px-margin pt-inset text-[17px] leading-[22px] text-muted-foreground">No team matches "{text.trim()}".</Text>}
      />
    </KeyboardAvoidingView>
  );
}
