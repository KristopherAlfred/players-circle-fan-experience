import { requireOptionalNativeModule } from "expo";
import { Platform, type StyleProp, type ViewStyle } from "react-native";

import { accent } from "@/lib/tabs";

export type Pin = { id: string; title: string; lat: number; lng: number };
export type EventMapProps = { pins: Pin[]; selected: string | null; onSelect: (id: string) => void; style?: StyleProp<ViewStyle> };

// The map part is new to the app, and Apple's map needs iOS 17: without either, the screen lists the events instead.
const ready = Number.parseInt(String(Platform.Version), 10) >= 17 && requireOptionalNativeModule("ExpoMaps") != null;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const maps = ready ? (require("expo-maps") as typeof import("expo-maps")) : null;
export const mapAvailable: boolean = ready;

export function EventMap({ pins, selected, onSelect, style }: EventMapProps) {
  if (!maps || !pins.length) return null;
  const focus = pins.find((p) => p.id === selected) ?? pins[0];
  return (
    <maps.AppleMaps.View
      style={style}
      colorScheme={maps.AppleMaps.MapColorScheme.DARK}
      cameraPosition={{ coordinates: { latitude: focus.lat, longitude: focus.lng }, zoom: pins.length === 1 || selected ? 10 : 3.5 }}
      markers={pins.map((p) => ({ id: p.id, title: p.title, coordinates: { latitude: p.lat, longitude: p.lng }, tintColor: p.id === selected ? accent : "#ffffff", systemImage: "sportscourt.fill" }))}
      onMarkerClick={(marker) => marker.id && onSelect(marker.id)}
    />
  );
}
