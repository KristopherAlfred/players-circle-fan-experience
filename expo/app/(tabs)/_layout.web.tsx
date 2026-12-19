import { Tabs } from "expo-router/js-tabs";
import { Compass, Crown, House, User, Users } from "lucide-react-native";

import { FloatingTabBar } from "@/components/floating-tab-bar";
import { accent, tabs } from "@/lib/tabs";

// The website's own tab icons.
const marks = { index: House, discover: Compass, circles: Users, players: Crown, profile: User };

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: accent }} tabBar={(props) => <FloatingTabBar {...props} />}>
      {tabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{ title: tab.title, tabBarIcon: ({ color, size }) => {
              const Mark = marks[tab.name];
              return <Mark color={color} size={size} strokeWidth={1.6} />;
            } }}
        />
      ))}
    </Tabs>
  );
}
