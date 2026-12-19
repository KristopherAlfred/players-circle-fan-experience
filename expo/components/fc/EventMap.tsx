import type { StyleProp, ViewStyle } from "react-native";

export type Pin = { id: string; title: string; lat: number; lng: number };
export type EventMapProps = { pins: Pin[]; selected: string | null; onSelect: (id: string) => void; style?: StyleProp<ViewStyle> };

// Only iPhone draws the map so far; elsewhere the screen lists the same events.
export const mapAvailable: boolean = false;
export function EventMap(_props: EventMapProps) {
  return null;
}
