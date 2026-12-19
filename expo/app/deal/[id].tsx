import { Dark } from "@/components/fc/Dark";
import { useParams } from "@/lib/params";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { Pressable } from "@/components/fc/Press";
import { go } from "@/lib/go";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { glass, Icon, Screen, scrim } from "@/components/fc/parts";
import { EmptyState } from "@/components/native";
import { GlassButton } from "@/components/ui/GlassButton";
import { useToast } from "@/components/ui/Toast";
import { img } from "@/lib/content";
import { ACTIVATE_MESSAGE, activateOffer, KIND_LABEL, money, offerById, offerState, PROVIDER_LABEL, redeemDemo, STATE_LABEL, today, toggleSaved } from "@/lib/deals";
import { success, tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { useSession } from "@/lib/session";
import { space } from "@/lib/theme";
import { cn } from "@/lib/utils";

const fill = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dateLabel = (d: string) => { const [y, m, day] = d.split("-").map(Number); return `${MONTHS[m - 1]} ${day}, ${y}`; };

function Points({ title, lines }: { title: string; lines: string[] }) {
  return (
    <View className={cn("gap-stack rounded-card p-inset", glass)}>
      <Text accessibilityRole="header" className="font-head text-[15px] text-foreground">{title}</Text>
      {lines.map((line) => <Text key={line} className="font-body text-[13px] leading-[19px] text-foreground/80">{line}</Text>)}
    </View>
  );
}

export default function DealScreen() {
  const { id } = useParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { wallet, setWallet, going } = useSession();
  const day = today();
  const offer = offerById(String(id), day);

  if (!offer) {
    return (
      <Screen back>
        <EmptyState title="This deal isn't available" description="Go back to Where to Watch to see what's on." />
      </Screen>
    );
  }
  const mine = wallet.find((e) => e.id === offer.id);
  const state = offerState(offer, day);
  const isGoing = !offer.partyId || going.includes(offer.partyId);
  const claimable = offer.providerId === "fancircle" && offer.kind === "coupon";

  const activate = () => {
    const { wallet: next, result } = activateOffer(wallet, offer, day, isGoing);
    if (result === "activated") {
      success();
      setWallet(() => next);
    }
    toast.show({ message: ACTIVATE_MESSAGE[result] });
  };

  return (
    <Screen back>
      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: insets.bottom + space.pause }}>
        <View style={{ height: 260 }}>
          <Image cachePolicy="memory-disk" source={img(offer.image)} style={fill} contentFit="cover" transition={200} />
          <LinearGradient colors={scrim} locations={[0.25, 0.7, 1]} style={fill} />
          <Dark className="flex-1 justify-end gap-stack px-inset pb-inset" style={readable}>
            <View className="flex-row gap-stack">
              <View className="min-h-[26px] justify-center rounded-full bg-primary px-item">
                <Text className="font-bodys text-[11px] text-primary-foreground">Save {offer.savePercent}%</Text>
              </View>
              <View className="min-h-[26px] justify-center rounded-full border border-edge-30 bg-background/70 px-item">
                <Text className="font-bodys text-[10px] uppercase text-foreground" style={{ letterSpacing: 1 }}>Demo offer</Text>
              </View>
            </View>
            <Text accessibilityRole="header" className="font-headi text-[26px] leading-[31px] text-foreground">{offer.title}</Text>
            <Text className="font-body text-[13px] text-foreground/80">{offer.venueName} · {PROVIDER_LABEL[offer.providerId]}</Text>
          </Dark>
        </View>

        <View className="gap-inset px-inset pt-inset" style={readable}>
          <Text className="font-body text-[15px] leading-[22px] text-foreground">{offer.description}</Text>
          <View className={cn("flex-row rounded-card p-inset", glass)}>
            <View className="flex-1 gap-inline">
              <Text className="font-bodym text-[10px] uppercase text-muted-foreground" style={{ letterSpacing: 1.2 }}>{KIND_LABEL[offer.kind]}</Text>
              <Text className="font-headr text-[26px] leading-[32px] text-foreground">{offer.price !== null ? money(offer.price) : "Free"}</Text>
              {offer.originalPrice !== null ? <Text className="font-body text-[12px] text-muted-foreground">Worth {money(offer.originalPrice)}</Text> : null}
            </View>
            <View className="flex-1 gap-inline border-l-hairline border-edge-15 pl-inset">
              <Text className="font-bodym text-[10px] uppercase text-muted-foreground" style={{ letterSpacing: 1.2 }}>{STATE_LABEL[state]}</Text>
              <Text className="font-head text-[15px] leading-[32px] text-foreground">Ends {dateLabel(offer.expires)}</Text>
            </View>
          </View>

          {mine?.code ? (
            <View className={cn("items-center gap-stack rounded-card p-inset", glass)}>
              <Text className="font-bodym text-[10px] uppercase text-muted-foreground" style={{ letterSpacing: 1.2 }}>{mine.redeemedOn ? "Used" : "Your demo coupon"}</Text>
              <Text selectable className="font-headb text-[24px] leading-[30px] text-foreground" style={{ letterSpacing: 2 }}>{mine.code}</Text>
              <Text className="text-center font-body text-[12px] leading-[17px] text-muted-foreground">A demo code. No restaurant accepts it.</Text>
              {!mine.redeemedOn ? (
                <Pressable accessibilityRole="button" onPress={() => { tick(); setWallet((w) => redeemDemo(w, offer, day)); toast.show({ message: "Demo coupon marked as used" }); }} className={cn("min-h-[44px] items-center justify-center rounded-full px-margin active:opacity-70", glass)}>
                  <Text className="font-bodys text-[14px] text-foreground">Mark as used</Text>
                </Pressable>
              ) : null}
            </View>
          ) : claimable && state === "available" ? (
            <>
              <GlassButton label="Activate demo coupon" prominent fullWidth onPress={activate} />
              {!isGoing ? (
                <Pressable accessibilityRole="link" onPress={go(`/event/${offer.partyId}`)} className="min-h-[44px] justify-center active:opacity-70">
                  <Text className="font-bodys text-[13px] text-primary">For watch party guests. Open the watch party to say you're going.</Text>
                </Pressable>
              ) : null}
            </>
          ) : (
            <View className={cn("rounded-card p-inset", glass)}>
              <Text className="font-body text-[13px] leading-[19px] text-foreground/80">
                {state !== "available" ? ACTIVATE_MESSAGE[state === "expired" ? "expired" : "sold_out"] : offer.kind === "voucher" ? "Paid vouchers can't be bought yet. Nothing is charged." : "This offer would be bought or claimed with its provider, which isn't connected."}
              </Text>
            </View>
          )}

          <Pressable accessibilityRole="button" accessibilityState={{ selected: !!mine?.saved }} onPress={() => { tick(); setWallet((w) => toggleSaved(w, offer.id)); }} className={cn("min-h-[44px] flex-row items-center justify-center gap-stack rounded-full active:opacity-70", glass)}>
            <Icon sf={mine?.saved ? "bookmark.fill" : "bookmark"} md="bookmark" size={16} />
            <Text className="font-bodys text-[14px] text-foreground">{mine?.saved ? "Saved to My Deals" : "Save for later"}</Text>
          </Pressable>

          <Points title="Who can use it" lines={offer.eligibility} />
          <Points title="How it works" lines={offer.redemption} />
          <Points title="Terms" lines={offer.terms} />
        </View>
      </ScrollView>
    </Screen>
  );
}
