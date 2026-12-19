// The five places of FanCircle, shared by the phone tab bar and Quick view's.
export const accent = "#e0282d";
export const accentTint = "#3a1214";
export const tabs = [
  { name: "index", title: "Home", sf: { default: "house", selected: "house.fill" }, md: "home" },
  { name: "discover", title: "Discover", sf: { default: "safari", selected: "safari.fill" }, md: "explore" },
  { name: "circles", title: "Circles", sf: { default: "person.2", selected: "person.2.fill" }, md: "group" },
  { name: "players", title: "Players", sf: { default: "crown", selected: "crown.fill" }, md: "crown" },
  { name: "profile", title: "Profile", sf: { default: "person", selected: "person.fill" }, md: "person" },
] as const;
