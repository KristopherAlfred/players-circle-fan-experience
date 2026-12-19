import { useLocalSearchParams } from "expo-router";
import { createContext, useContext } from "react";

/** Set around a page drawn inside the hold preview: what the page was asked for, in place of the screen's own address. */
export const PreviewParams = createContext<Record<string, string> | null>(null);

/** A screen's address values; inside the hold preview, the previewed page's. Screens read these instead of `useLocalSearchParams`. */
export function useParams<T extends Record<string, string | undefined>>(): T {
  const preview = useContext(PreviewParams);
  const own = useLocalSearchParams();
  return (preview ?? own) as T;
}
