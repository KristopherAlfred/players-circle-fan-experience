// The five places of FanCircle, shared by the phone tab bar and Quick view's.
export const accent = "#e0282d";
export const accentTint = "#3a1214";
export const tabs = [
  { name: "index", title: "Home", sf: { default: "house", selected: "house.fill" }, md: "home" },
  { name: "discover", title: "Discover", sf: { default: "magnifyingglass", selected: "magnifyingglass" }, md: "search" },
  { name: "circles", title: "Circles", sf: { default: "person.3", selected: "person.3.fill" }, md: "groups" },
  { name: "players", title: "Players", sf: { default: "crown", selected: "crown.fill" }, md: "workspace_premium" },
  { name: "profile", title: "Profile", sf: { default: "person.crop.circle", selected: "person.crop.circle.fill" }, md: "account_circle" },
] as const;
