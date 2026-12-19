import { useIsFocused } from "expo-router";
import { Component, type ComponentType, type ReactNode, useContext } from "react";
import { Modal, Pressable as Base, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, { ZoomIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { tick } from "@/lib/haptics";
import { useReduceMotion } from "@/lib/motion";
import { PreviewParams } from "@/lib/params";
import { hidePeek, type Page, pageFor, usePeek } from "@/lib/peek";

/* eslint-disable @typescript-eslint/no-require-imports */
// Loaded when first previewed: the screens themselves draw this host.
const PAGES: Record<Page, () => ComponentType> = {
  discover: () => require("@/app/(tabs)/discover").default,
  circles: () => require("@/app/(tabs)/circles").default,
  players: () => require("@/app/(tabs)/players").default,
  profile: () => require("@/app/(tabs)/profile").default,
  tickets: () => require("@/app/tickets").default,
  map: () => require("@/app/map").default,
  calendar: () => require("@/app/calendar").default,
  myDeals: () => require("@/app/my-deals").default,
  team: () => require("@/app/team/[id]").default,
  event: () => require("@/app/event/[id]").default,
  deal: () => require("@/app/deal/[id]").default,
  game: () => require("@/app/game/[league]/[id]/index").default,
  gameEvents: () => require("@/app/game/[league]/[id]/events").default,
};
/* eslint-enable @typescript-eslint/no-require-imports */

/** A page that fails inside the preview leaves the frame empty instead of taking the app down. */
class Safe extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * Drawn by the screen in front: holding a button shows the page it opens, live and small.
 * It sits inside the screen so the previewed page has the app's navigation around it.
 */
export function PeekHost() {
  const peek = usePeek();
  const focused = useIsFocused();
  const nested = useContext(PreviewParams) !== null;
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const still = useReduceMotion();
  const found = peek && focused && !nested ? pageFor(peek.to) : null;
  if (!peek || !found) return null;
  const Shown = PAGES[found.page]();
  const scale = Math.min(0.76, (height - insets.top - insets.bottom - 112) / height);
  const open = () => {
    tick();
    hidePeek();
    peek.open();
  };
  return (
    <Modal transparent visible animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={hidePeek}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <Base accessibilityRole="button" accessibilityLabel="Close preview" onPress={hidePeek} style={StyleSheet.absoluteFill}>
          <View className="flex-1 bg-black/80" />
        </Base>
        <View pointerEvents="box-none" style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 14, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 8 }}>
          <Animated.View entering={still ? undefined : ZoomIn.duration(220)}>
            <Base accessibilityRole="button" accessibilityLabel="Open this page" onPress={open}>
              <View className="overflow-hidden rounded-[30px] border border-foreground/30 bg-background" style={{ width: width * scale, height: height * scale, boxShadow: "0px 18px 40px rgba(0,0,0,0.6)" }}>
                {/* The real page at full size, shrunk to fit; it cannot be touched in here. */}
                <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: "absolute", top: 0, left: 0, width, height, transformOrigin: "top left", transform: [{ scale }] }}>
                  <PreviewParams.Provider value={found.params}>
                    <Safe key={peek.to}>
                      <Shown />
                    </Safe>
                  </PreviewParams.Provider>
                </View>
              </View>
            </Base>
          </Animated.View>
          <View className="flex-row gap-[10px]" style={{ width: width * scale }}>
            <Base accessibilityRole="button" onPress={hidePeek} className="min-h-[46px] flex-1 items-center justify-center rounded-full border border-foreground/30 bg-foreground/10 active:opacity-70">
              <Text className="font-bodys text-[14px] text-foreground">Close</Text>
            </Base>
            <Base accessibilityRole="button" onPress={open} className="min-h-[46px] flex-1 items-center justify-center rounded-full border border-primary bg-primary active:opacity-80">
              <Text className="font-bodys text-[14px] text-primary-foreground">Open</Text>
            </Base>
          </View>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}
