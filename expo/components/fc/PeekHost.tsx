import { Image } from "expo-image";
import { Pressable as Base, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn, ZoomIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { tick } from "@/lib/haptics";
import { useReduceMotion } from "@/lib/motion";
import { hidePeek, usePeek } from "@/lib/peek";

/** Mounted once in the root layout: the glass preview a press-and-hold opens over whatever was held. */
export function PeekHost() {
  const peek = usePeek();
  const insets = useSafeAreaInsets();
  const still = useReduceMotion();
  if (!peek) return null;
  const open = () => {
    tick();
    hidePeek();
    peek.open?.();
  };
  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal>
      <Animated.View
        entering={still ? undefined : FadeIn.duration(140)}
        style={StyleSheet.absoluteFill}
      >
        <Base
          accessibilityRole="button"
          accessibilityLabel="Close preview"
          onPress={hidePeek}
          style={StyleSheet.absoluteFill}
        >
          <View className="flex-1 bg-black/75" />
        </Base>
      </Animated.View>
      <View
        pointerEvents="box-none"
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: 28,
          paddingTop: insets.top + 16,
          paddingBottom: insets.bottom + 16,
        }}
      >
        <Animated.View
          entering={still ? undefined : ZoomIn.duration(200)}
          style={{ width: "100%", maxWidth: 330 }}
        >
          <View
            className="overflow-hidden rounded-[28px] border border-foreground/30 bg-card"
            style={{ boxShadow: "0px 18px 40px rgba(0,0,0,0.6)" }}
          >
            {peek.photo && !peek.logo ? (
              <Image
                cachePolicy="memory-disk"
                source={peek.photo}
                style={{ width: "100%", height: 172 }}
                contentFit="cover"
              />
            ) : null}
            <View className="gap-[8px] p-[18px]">
              {peek.photo && peek.logo ? (
                <View className="mb-[4px] h-[64px] w-[64px] items-center justify-center rounded-[18px] border border-foreground/25 bg-foreground/10">
                  <Image
                    cachePolicy="memory-disk"
                    source={peek.photo}
                    style={{ width: 44, height: 44 }}
                    contentFit="contain"
                  />
                </View>
              ) : null}
              {peek.tag ? (
                <View className="self-start rounded-full border border-foreground/30 bg-foreground/10 px-[10px] py-[4px]">
                  <Text
                    className="font-bodys text-[9.5px] uppercase leading-[12px] text-foreground"
                    style={{ letterSpacing: 1 }}
                  >
                    {peek.tag}
                  </Text>
                </View>
              ) : null}
              <Text
                accessibilityRole="header"
                className="font-head text-[20px] leading-[25px] text-foreground"
              >
                {peek.title}
              </Text>
              {peek.lines?.map((line, i) => (
                <Text key={i} className="font-body text-[13.5px] leading-[19px] text-foreground/75">
                  {line}
                </Text>
              ))}
              <View className="mt-[8px] flex-row gap-[10px]">
                <Base
                  accessibilityRole="button"
                  onPress={hidePeek}
                  className="min-h-[46px] flex-1 items-center justify-center rounded-full border border-foreground/30 bg-foreground/10 active:opacity-70"
                >
                  <Text className="font-bodys text-[14px] text-foreground">Close</Text>
                </Base>
                {peek.open ? (
                  <Base
                    accessibilityRole="button"
                    onPress={open}
                    className="min-h-[46px] flex-1 items-center justify-center rounded-full border border-primary bg-primary active:opacity-80"
                  >
                    <Text className="font-bodys text-[14px] text-primary-foreground">
                      {peek.action ?? "Open"}
                    </Text>
                  </Base>
                ) : null}
              </View>
            </View>
          </View>
        </Animated.View>
      </View>
    </View>
  );
}
