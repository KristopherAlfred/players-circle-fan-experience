// Players Circle athletes shown on the Players Circle tab. Names, photos and events come only from the preserved sponsored
// event previews: no follower totals, verification marks or events are invented here.
import { COMMUNITY_MEDIA as M } from "@/lib/playersTvCommunity";
import { SPONSORED_EVENT_PREVIEWS } from "@/lib/circleEvents/sponsoredEventPreviews";
import type { CircleEvent } from "@/lib/circleEvents/model";
import { sponsorsInOrder } from "./eventDiscovery";

export type PlayersCircleAthlete = { id: string; name: string; sport: string; photo: string; cover: string; eventIds: string[] };
export const PLAYERS_CIRCLE_ATHLETES: PlayersCircleAthlete[] = [
  { id: "travis-kelce", name: "Travis Kelce", sport: "Football", photo: M.kelcePortrait, cover: M.kelceEntrance, eventIds: ["travis-kelce-meet-and-greet"] },
  { id: "kyrie-irving", name: "Kyrie Irving", sport: "Basketball", photo: M.kyrieHoodie, cover: M.kyrieCourt, eventIds: ["kyrie-irving-shoe-giveaway"] },
  { id: "sloane-stephens", name: "Sloane Stephens", sport: "Tennis", photo: M.sloaneForehand, cover: M.sloaneCourt, eventIds: ["sloane-stephens-tennis-clinic"] },
  { id: "damian-lillard", name: "Damian Lillard", sport: "Basketball", photo: M.dameStudio, cover: M.dameRed, eventIds: ["damian-lillard-three-point-contest", "damian-lillard-dallas-meet-and-greet"] },
];
export const athleteById = (id: string) => PLAYERS_CIRCLE_ATHLETES.find(a => a.id === id);

export const PC_FILTERS = ["All", "Events", "Experiences", "Giveaways"] as const;
export type PlayersCircleFilter = (typeof PC_FILTERS)[number];
/** Which chip an event sits under: giveaways by their perks, hands-on pop-ups as experiences, everything else as events. */
export function playersCircleKind(event: Pick<CircleEvent, "title" | "event_type">): Exclude<PlayersCircleFilter, "All"> {
  if (/giveaway/i.test(event.title)) return "Giveaways";
  if (/pop-up|clinic|contest/i.test(`${event.event_type} ${event.title}`)) return "Experiences";
  return "Events";
}
/** Every sponsored Players Circle card in the owner's order, narrowed by the chosen chip. "All" never drops a card. */
export function playersCircleEvents(filter: PlayersCircleFilter = "All", events: CircleEvent[] = SPONSORED_EVENT_PREVIEWS): CircleEvent[] {
  const ordered = sponsorsInOrder(events);
  return filter === "All" ? ordered : ordered.filter(event => playersCircleKind(event) === filter);
}
export const athleteEvents = (athlete: PlayersCircleAthlete) => SPONSORED_EVENT_PREVIEWS.filter(event => athlete.eventIds.includes(event.id));
