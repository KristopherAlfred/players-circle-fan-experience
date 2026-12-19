import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Link } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { money, type Offer, offerState, PROVIDER_LABEL, STATE_LABEL } from "@/lib/deals";
import { img } from "@/lib/content";

import { Tilt } from "./Tilt";

const fill = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const;

/** A deal as the website shows it: the photo, how much it saves, who offers it, and a Demo mark on every one. */
export function DealCard({ offer, day, width }: { offer: Offer; day: string; width?: number }) {
  const state = offerState(offer, day);
  const price = offer.price !== null && offer.originalPrice !== null ? `${money(offer.price)} for ${money(offer.originalPrice)}` : `${offer.savePercent}% off`;
  return (
    <Link href={`/deal/${encodeURIComponent(offer.id)}`} asChild>
      <Pressable accessibilityRole="link" accessibilityLabel={`Demo offer. ${offer.title} at ${offer.venueName}. ${price}. ${STATE_LABEL[state]}`} style={{ width }}>
        <Tilt>
          <View className="h-[188px] justify-between overflow-hidden rounded-card border border-foreground/15 bg-card p-item">
            <Image source={img(offer.image)} style={fill} contentFit="cover" transition={200} />
            <LinearGradient colors={["rgba(9,9,11,0.7)", "rgba(9,9,11,0.1)", "rgba(9,9,11,0.94)"]} locations={[0, 0.45, 1]} style={fill} />
            <View className="flex-row items-center justify-between">
              <View className="min-h-[24px] justify-center rounded-full bg-primary px-stack">
                <Text className="font-bodys text-[11px] text-primary-foreground">Save {offer.savePercent}%</Text>
              </View>
              <View className="min-h-[24px] justify-center rounded-full border border-foreground/30 bg-background/70 px-stack">
                <Text className="font-bodys text-[10px] uppercase text-foreground" style={{ letterSpacing: 1 }}>Demo</Text>
              </View>
            </View>
            <View className="gap-inline">
              <Text className="font-bodys text-[10px] uppercase text-foreground/80" style={{ letterSpacing: 1.2 }}>{PROVIDER_LABEL[offer.providerId]}</Text>
              <Text className="font-head text-[15px] leading-[20px] text-foreground" numberOfLines={2}>{offer.title}</Text>
              <Text className="font-body text-[11px] text-foreground/80" numberOfLines={1}>{state === "available" ? offer.venueName : `${STATE_LABEL[state]} · ${offer.venueName}`}</Text>
            </View>
          </View>
        </Tilt>
      </Pressable>
    </Link>
  );
}
