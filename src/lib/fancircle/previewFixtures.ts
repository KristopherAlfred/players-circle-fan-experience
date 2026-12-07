import fans from "@/assets/community/fans_celebrating.jpg.asset.json";
import arena from "@/assets/community/arena_red_lights.jpg.asset.json";
import cowboysParty from "@/assets/fancircle/events/cowboys-watch-party.jpg.asset.json";
import bullsParty from "@/assets/fancircle/events/bulls-watch-party.jpg.asset.json";
import avatar from "@/assets/fancircle/fan-avatar.jpg.asset.json";
import { COMMUNITY_MEDIA } from "@/lib/playersTvCommunity";
import type { PreviewBooking } from "./contracts";

/** Isolated design fixtures; never persisted, counted as real activity or sent to the backend. */
export const PREVIEW_FAN = { id: "preview-maya", name: "Maya Johnson", handle: "mayaj", bio: "Chicago local. Cowboys fan. Always here for game day.", city: "Chicago, IL", teams: ["Dallas Cowboys", "Chicago Bulls"], avatar: avatar.url, cover: arena.url };
export const PREVIEW_CIRCLES = [
  { id: "preview-cowboys-chicago", name: "Cowboys Fans in Chicago", category: "Football · Chicago", description: "A home for Cowboys fans in the Windy City. Game-day conversations, local meetups and a little friendly rivalry.", image: cowboysParty.url },
  { id: "preview-chicago-hoops", name: "Chicago Hoops Collective", category: "Basketball · Chicago", description: "For the fans who live for the fourth quarter. Talk hoops, find your people and celebrate the game.", image: bullsParty.url },
];
export const PREVIEW_POSTS = [
  { id: "preview-post-1", author: PREVIEW_FAN, circleId: "preview-cowboys-chicago", text: "Any Cowboys fans in Chicago watching with us Sunday? Nothing beats game day with your people. 🏈", image: fans.url },
  { id: "preview-post-2", author: { ...PREVIEW_FAN, id: "preview-jordan", name: "Jordan Davis", handle: "jordancourtside" }, circleId: "preview-chicago-hoops", text: "The lights. The crowd. The energy. Who else is counting down to tip-off?", image: arena.url },
];
export const PREVIEW_BOOKING: PreviewBooking = { eventId: "preview-cowboys-watch-party", status: "draft", venueConfirmed: false, termsVersion: 1, acceptedVersion: 0, game: "Cowboys game · schedule pending", venue: "Sample Chicago sports bar", room: "Game-day room", seats: 0, sound: "To be agreed", minimum: "Not confirmed", deposit: "Not confirmed" };
/** Sample collection photography, not activity or attendance records. */
export const PREVIEW_PROFILE_MOMENTS = [
  { image: COMMUNITY_MEDIA.fans, text: "Game-day energy. Sample collection photo." },
  { image: COMMUNITY_MEDIA.arena, text: "Under the arena lights. Sample collection photo." },
  { image: COMMUNITY_MEDIA.giannisFans, text: "For the fans. Sample collection photo." },
  { image: COMMUNITY_MEDIA.kyrieDrive, text: "Courtside moments. Sample collection photo." },
  { image: COMMUNITY_MEDIA.giannisSigning, text: "Closer to the game. Sample collection photo." },
  { image: COMMUNITY_MEDIA.sloaneCourt, text: "On the court. Sample collection photo." },
].map((moment, index) => ({ ...moment, id: `sample-collection-${index}`, author: PREVIEW_FAN, circleId: "", }));
