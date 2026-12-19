import { router } from "expo-router";
import { useState } from "react";
import { FlatList, ScrollView, Text, View } from "react-native";
import { Pressable } from "@/components/fc/Press";
import { go } from "@/lib/go";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DealCard } from "@/components/fc/Deals";
import { Chip, glass, Screen, useBarHeight } from "@/components/fc/parts";
import { money, offerById, offerState, savings, today } from "@/lib/deals";
import { readable } from "@/lib/layout";
import { useSession } from "@/lib/session";
import { space } from "@/lib/theme";
import { cn } from "@/lib/utils";

const TABS = ["Saved", "Active", "Redeemed", "Expired"] as const;
type Tab = (typeof TABS)[number];

export default function MyDealsScreen() {
  const insets = useSafeAreaInsets();
  const bar = useBarHeight();
  const { wallet } = useSession();
  const [tab, setTab] = useState<Tab>("Saved");
  const day = today();
  const entries = wallet.flatMap((e) => {
    const offer = offerById(e.id, day);
    if (!offer) return [];
    const expired = !e.redeemedOn && offerState(offer, day) === "expired";
    const where: Tab = e.redeemedOn ? "Redeemed" : expired ? "Expired" : e.code ? "Active" : "Saved";
    return [{ offer, where }];
  });
  const shown = entries.filter((e) => e.where === tab);
  const potential = entries.filter((e) => e.where === "Saved" || e.where === "Active").reduce((sum, e) => sum + savings(e.offer), 0);

  return (
    <Screen back>
      <FlatList
        className="flex-1"
        data={shown}
        keyExtractor={(e) => e.offer.id}
        contentContainerStyle={[readable, { paddingTop: bar + space.inset, paddingBottom: insets.bottom + space.pause, gap: space.item }]}
        renderItem={({ item }) => <View className="px-inset"><DealCard offer={item.offer} day={day} /></View>}
        ListHeaderComponent={
          <View className="gap-inset pb-stack">
            <View className="gap-inline px-inset">
              <Text accessibilityRole="header" className="font-headb text-[26px] leading-[32px] text-foreground">My Deals & Rewards</Text>
              <Text className="font-body text-[12px] leading-[17px] text-foreground/80">Demo deals kept on this phone. Nothing here was bought, and no restaurant accepts these codes.</Text>
            </View>
            <View className={cn("mx-inset gap-inline rounded-card p-inset", glass)}>
              <Text className="font-bodym text-[10px] uppercase text-muted-foreground" style={{ letterSpacing: 1.2 }}>Example savings on saved and active deals</Text>
              <Text className="font-headr text-[30px] leading-[36px] text-foreground" style={{ fontVariant: ["tabular-nums"] }}>{money(potential)}</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.inset, gap: space.stack }}>
              {TABS.map((t) => <Chip key={t} label={t} selected={t === tab} onPress={() => setTab(t)} />)}
            </ScrollView>
          </View>
        }
        ListEmptyComponent={
          <View className="gap-item px-inset">
            <Text className="font-body text-[15px] leading-[22px] text-muted-foreground">
              {tab === "Saved" ? "Deals you save appear here." : tab === "Active" ? "Coupons you activate appear here." : tab === "Redeemed" ? "Coupons you mark as used appear here." : "Deals that ran out before you used them appear here."}
            </Text>
            <Pressable accessibilityRole="button" onPress={go({ pathname: "/discover", params: { show: "Where to Watch" } })} className={cn("min-h-[44px] items-center justify-center self-start rounded-full px-margin active:opacity-70", glass)}>
              <Text className="font-bodys text-[14px] text-foreground">Find a deal</Text>
            </Pressable>
          </View>
        }
      />
    </Screen>
  );
}
