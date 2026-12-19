import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

/** A light detent for a scrub step or a value change. Never `selectionAsync` on Android: that is a 50 ms buzz. */
let lastTick = 0;
export function tick() {
  // One tap, one tick: a button that ticks itself and its handler do not double up.
  const now = Date.now();
  if (now - lastTick < 60) return;
  lastTick = now;
  if (Platform.OS !== "android") {
    Haptics.selectionAsync().catch(() => {});
    return;
  }
  // Segment_Frequent_Tick needs API 34 and rejects below it.
  Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Segment_Frequent_Tick).catch(() =>
    Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Clock_Tick).catch(() => {}),
  );
}

/** A goal reached, once. */
export function success() {
  if (Platform.OS === "android") {
    Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Confirm).catch(() => {});
    return;
  }
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}

/** A light knock: a thrown card landing, an object set down. */
export function impact() {
  if (Platform.OS === "android") {
    // Gesture_End needs API 30 and rejects below it.
    Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Gesture_End).catch(() =>
      Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Context_Click).catch(() => {}),
    );
    return;
  }
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

/** A firmer knock when a held button opens its preview. */
export function hold() {
  if (Platform.OS === "android") {
    Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Long_Press).catch(() => {});
    return;
  }
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
}
