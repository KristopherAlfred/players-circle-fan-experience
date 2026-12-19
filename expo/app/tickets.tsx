import { Image } from "expo-image";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Input } from "@/components/ui/Input";
import { readable } from "@/lib/layout";
import { type Game, loadScores, searchGames, seatGeekUrl } from "@/lib/scores";
import { space } from "@/lib/theme";

function GameRow({ game }: { game: Game }) {
  return (
    <View className="gap-item px-inset py-item">
      <View className="flex-row items-center gap-item">
        <Image source={game.away.logo} style={{ width: 36, height: 36 }} contentFit="contain" />
        <Image source={game.home.logo} style={{ width: 36, height: 36 }} contentFit="contain" />
        <View className="flex-1">
          <Text className="font-body text-[17px] font-head leading-[22px] text-foreground">{game.away.name} at {game.home.name}</Text>
          <Text className="font-body text-[15px] leading-[20px] text-muted-foreground">{game.detail}</Text>
          {game.venue ? <Text className="font-body text-[15px] leading-[20px] text-muted-foreground">{game.venue}</Text> : null}
        </View>
      </View>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`Buy tickets for ${game.away.name} at ${game.home.name} on SeatGeek`}
        onPress={() => WebBrowser.openBrowserAsync(seatGeekUrl(game.home.name, game.away.name)).catch(() => {})}
        className="min-h-[44px] items-center justify-center rounded-full bg-primary px-inset active:opacity-80"
      >
        <Text className="font-body text-[17px] font-headb text-primary-foreground">Buy on SeatGeek</Text>
      </Pressable>
    </View>
  );
}

export default function TicketsScreen() {
  const insets = useSafeAreaInsets();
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
      <FlatList
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        data={shown}
        keyExtractor={(g) => g.id}
        contentContainerStyle={[readable, { paddingTop: space.inset, paddingBottom: insets.bottom + space.group }]}
        renderItem={({ item }) => <GameRow game={item} />}
        ItemSeparatorComponent={() => <View className="mx-margin h-hairline bg-border" />}
        ListHeaderComponent={
          <View className="gap-stack px-inset pb-item">
            <Input value={text} onChangeText={setText} placeholder="Search teams, leagues, venues" returnKeyType="search" autoCorrect={false} accessibilityLabel="Search upcoming games" />
            <Text className="font-body text-[13px] leading-[18px] text-muted-foreground">Upcoming games on today's board. Tickets are bought on SeatGeek.</Text>
          </View>
        }
        ListEmptyComponent={
          failed ? (
            <View className="gap-item px-inset pt-inset">
              <Text className="font-body text-[17px] leading-[22px] text-muted-foreground">Games couldn't load. Check your connection and try again.</Text>
              <Pressable accessibilityRole="button" onPress={load} className="min-h-[44px] items-center justify-center self-start rounded-full bg-secondary px-inset active:opacity-70">
                <Text className="font-body text-[17px] font-head text-foreground">Retry</Text>
              </Pressable>
            </View>
          ) : games === null ? (
            <View className="gap-item px-inset pt-inset">
              {[0, 1, 2].map((i) => <View key={i} className="h-[112px] rounded-card bg-muted" />)}
            </View>
          ) : (
            <Text className="px-inset pt-inset font-body text-[17px] leading-[22px] text-muted-foreground">
              {text.trim() ? `No upcoming game matches "${text.trim()}".` : "No upcoming games on the board right now."}
            </Text>
          )
        }
      />
    </KeyboardAvoidingView>
  );
}
