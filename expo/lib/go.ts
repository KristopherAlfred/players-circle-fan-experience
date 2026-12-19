import { type Href, router } from "expo-router";

import { type Destination, pathOf } from "./peek";

const TABS = ["/", "/discover", "/circles", "/players", "/profile"];

/**
 * A button handler that opens a page and says which one, so holding the button can preview it.
 * A tab is switched to; any other page is pushed on top.
 */
export function go(to: Destination): (() => void) & { to: string } {
  const path = pathOf(to);
  const tab = TABS.includes(path.split("?")[0]);
  return Object.assign(() => (tab ? router.navigate(to as Href) : router.push(to as Href)), { to: path });
}
