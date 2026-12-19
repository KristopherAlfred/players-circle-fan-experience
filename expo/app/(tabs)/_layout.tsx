import { useSegments } from "expo-router";
import { NativeTabs } from "expo-router/native-tabs";
import { useEffect, useRef } from "react";

import { usePlatformTabsOptions } from "@/components/native";
import { tick } from "@/lib/haptics";
import { accent, accentTint, tabs } from "@/lib/tabs";

// The bar shrinks as the page scrolls, as the website's pill does (owner asked for the website's behaviour).
export default function TabsLayout() {
  const platform = usePlatformTabsOptions();
  // The light tap vibration when the fan changes tab, as on every other button.
  const segments = useSegments() as string[];
  const tab = segments[0] === "(tabs)" ? (segments[1] ?? "index") : null;
  const last = useRef(tab);
  useEffect(() => {
    if (!tab || tab === last.current) return;
    if (last.current) tick();
    last.current = tab;
  }, [tab]);
  return (
    <NativeTabs {...platform} tintColor={accent} indicatorColor={accentTint} labelVisibilityMode="labeled" minimizeBehavior="onScrollDown">
      {tabs.map((tab) => (
        <NativeTabs.Trigger key={tab.name} name={tab.name}>
          <NativeTabs.Trigger.Icon sf={tab.sf} md={tab.md} />
          <NativeTabs.Trigger.Label>{tab.title}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
