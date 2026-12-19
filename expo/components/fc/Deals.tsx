import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Link } from "expo-router";
import { Text, View } from "react-native";
import { Pressable } from "@/components/fc/Press";

import { KIND_LABEL, money, type Offer, offerState, PROVIDER_LABEL, STATE_LABEL } from "@/lib/deals";
import { img } from "@/lib/content";
import { tone } from "@/lib/theme";
import { cn } from "@/lib/utils";

import { Tilt } from "./Tilt";

const fill = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "Jan 31, 2027" for a `YYYY-MM-DD` day. */
const endLabel = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
};

/** A deal as the website shows it: the photo with who offers it and a Demo mark, then the place, the offer and what it saves. */
export function DealCard({ offer, day, width }: { offer: Offer; day: string; width?: number }) {
  const state = offerState(offer, day);
  const own = offer.providerId === "fancircle";
  const priced = offer.price !== null && offer.originalPrice !== null;
  const price = priced ? `${money(offer.price!)} instead of ${money(offer.originalPrice!)}` : `${offer.savePercent}% off`;
  return (
    <Link href={`/deal/${encodeURIComponent(offer.id)}`} asChild>
      <Pressable accessibilityRole="link" accessibilityLabel={`Demo offer. ${offer.title} at ${offer.venueName}. ${price}. ${STATE_LABEL[state]}`} peek={{ title: offer.title, tag: "Demo offer", lines: [offer.venueName, price, STATE_LABEL[state]], action: "See deal" }} style={{ width }}>
        <Tilt radius={24}>
          <View className="overflow-hidden rounded-[24px] border border-foreground/20 bg-card">
            <View className="h-[132px] justify-between p-[10px]">
              <Image cachePolicy="memory-disk" source={img(offer.image)} style={fill} contentFit="cover" transition={200} />
              <LinearGradient colors={[tone.shadeSoft, tone.clear, tone.shadeSoft]} locations={[0, 0.5, 1]} style={fill} />
              <View className={cn("min-h-[22px] flex-row items-center gap-[5px] self-start overflow-hidden rounded-full border px-[9px]", own ? "border-primary" : "border-foreground/25 bg-background/75")}>
                {own ? <LinearGradient colors={[tone.redTop, tone.redDeep]} style={fill} /> : null}
                {offer.providerId === "groupon" ? (
                  <View className="h-[14px] w-[14px] items-center justify-center rounded-full bg-emerald-500">
                    <Text className="font-bodys text-[9px] leading-[12px] text-background">G</Text>
                  </View>
                ) : null}
                <Text className="font-bodys text-[9.5px] text-foreground">{PROVIDER_LABEL[offer.providerId]}</Text>
              </View>
              <View className="min-h-[20px] justify-center self-end rounded-full bg-background/70 px-stack">
                <Text className="font-bodym text-[9px] uppercase text-foreground/90" style={{ letterSpacing: 0.6 }}>Demo</Text>
              </View>
            </View>
            <View className="gap-[5px] px-item pb-item pt-[10px]">
              <Text className="font-body text-[10px] text-foreground/60" numberOfLines={1}>{state === "available" ? offer.venueName : `${STATE_LABEL[state]} · ${offer.venueName}`}</Text>
              <Text className="font-head text-[14px] leading-[18px] text-foreground" numberOfLines={1}>{offer.title}</Text>
              <View className="flex-row items-center gap-stack">
                {priced ? <Text className="font-headb text-[16px] leading-[20px] text-foreground">{money(offer.price!)}</Text> : null}
                {priced ? <Text className="font-body text-[10.5px] text-foreground/60" style={{ textDecorationLine: "line-through" }}>{money(offer.originalPrice!)}</Text> : null}
                <View className="min-h-[20px] justify-center rounded-full border border-emerald-400/50 bg-emerald-500/20 px-stack">
                  <Text className="font-bodys text-[10px] text-emerald-300">Save {offer.savePercent}%</Text>
                </View>
              </View>
              <Text className="font-body text-[9.5px] leading-[13px] text-foreground/60" numberOfLines={1}>{KIND_LABEL[offer.kind]} · ends {endLabel(offer.expires)}</Text>
            </View>
          </View>
        </Tilt>
      </Pressable>
    </Link>
  );
}
