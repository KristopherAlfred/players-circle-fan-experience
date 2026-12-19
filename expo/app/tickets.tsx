import { Image } from "expo-image";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { glass, Icon, Screen, useBarHeight } from "@/components/fc/parts";
import { Tilt } from "@/components/fc/Tilt";
import { readable } from "@/lib/layout";
import { type Game, loadScores, searchGames, seatGeekUrl } from "@/lib/scores";
import { space, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

function GameRow({ game }: { game: Game }) {
  return (
    <View className="mx-inset">
    <Tilt radius={22} max={5}>
    <View className={cn("gap-item rounded-[22px] p-inset", glass)}>
      <View className="flex-row items-center gap-item">
        <Image cachePolicy="memory-disk" source={game.away.logo} style={{ width: 36, height: 36 }} contentFit="contain" />
        <Image cachePolicy="memory-disk" source={game.home.logo} style={{ width: 36, height: 36 }} contentFit="contain" />
        <View className="flex-1">
          <Text className="font-head text-[15px] leading-[20px] text-foreground">{game.away.name} at {game.home.name}</Text>
          <Text className="font-body text-[12px] leading-[17px] text-muted-foreground">{game.detail}</Text>
          {game.venue ? <Text className="font-body text-[12px] leading-[17px] text-muted-foreground">{game.venue}</Text> : null}
        </View>
      </View>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`Buy tickets for ${game.away.name} at ${game.home.name} on SeatGeek`}
        onPress={() => WebBrowser.openBrowserAsync(seatGeekUrl(game.home.name, game.away.name)).catch(() => {})}
        className="min-h-[44px] items-center justify-center rounded-full bg-primary px-inset active:opacity-80"
      >
        <Text className="font-bodys text-[14px] text-primary-foreground">Buy on SeatGeek</Text>
      </Pressable>
    </View>
    </Tilt>
    </View>
  );
}

export default function TicketsScreen() {
  const insets = useSafeAreaInsets();
  const bar = useBarHeight();
  const c = useThemeColors();
  const [games, setGames] = useState<Game[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [text, setText] = useState("");

  const load = useCallback(() => {
    setFailed(false);
    loadScores().then((all) => setGames(all.filter((g) => g.state === "pre"))).catch(() => setFailed(true));
  }, []);
  useEffect(load, [load]);

  const shown = useMemo(() => searchGames(games ?? [], text), [games, text]);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Screen back>
      <FlatList
        className="flex-1"
        contentInsetAdjustmentBehavior="never"
        keyboardShouldPersistTaps="handled"
        data={shown}
        keyExtractor={(g) => g.id}
        contentContainerStyle={[readable, { paddingTop: bar + space.inset, paddingBottom: insets.bottom + space.group }]}
        renderItem={({ item }) => <GameRow game={item} />}
        ItemSeparatorComponent={() => <View className="h-item" />}
        ListHeaderComponent={
          <View className="gap-item px-inset pb-inset">
            <Text accessibilityRole="header" className="text-center font-headi text-[28px] leading-[34px] text-foreground">Game Tickets</Text>
            <Text className="text-center font-body text-[12px] text-foreground/80">NBA, NFL, College, and More — Get In the Game.</Text>
            <View className={cn("min-h-[48px] flex-row items-center gap-item rounded-full px-inset", glass)}>
              <Icon sf="magnifyingglass" size={18} />
              <TextInput
                value={text}
                onChangeText={setText}
                placeholder="Search teams, cities, venues or dates"
                placeholderTextColor={c.mutedForeground}
                returnKeyType="search"
                autoCorrect={false}
                accessibilityLabel="Search upcoming games"
                className="min-h-[44px] flex-1 font-body text-[15px] text-foreground"
              />
            </View>
            <Text className="font-body text-[11px] leading-[16px] text-muted-foreground">Upcoming games on today's board. Tickets are bought on SeatGeek.</Text>
          </View>
        }
        ListEmptyComponent={
          failed ? (
            <View className="gap-item px-inset pt-inset">
              <Text className="font-body text-[17px] leading-[22px] text-muted-foreground">Games couldn't load. Check your connection and try again.</Text>
              <Pressable accessibilityRole="button" onPress={load} className="min-h-[44px] items-center justify-center self-start rounded-full border border-foreground/15 bg-foreground/5 px-inset active:opacity-70">
                <Text className="font-bodys text-[14px] text-foreground">Retry</Text>
              </Pressable>
            </View>
          ) : games === null ? (
            <View className="gap-item px-inset pt-inset">
              {[0, 1, 2].map((i) => <View key={i} className="h-[124px] rounded-card bg-muted" />)}
            </View>
          ) : (
            <Text className="px-inset pt-inset text-center font-body text-[13px] leading-[18px] text-muted-foreground">
              {text.trim() ? `No upcoming game matches "${text.trim()}".` : "No upcoming games on the board right now."}
            </Text>
          )
        }
      />
      </Screen>
    </KeyboardAvoidingView>
  );
}
