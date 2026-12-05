import dame_studio_green from "@/assets/community/dame_studio_green.jpg.asset.json";
import kyrie_drive from "@/assets/community/kyrie_drive.jpg.asset.json";
import sloane_forehand from "@/assets/community/sloane_forehand.jpg.asset.json";
import kyrie_world_tour from "@/assets/community/kyrie_world_tour.jpg.asset.json";
import arena_red_lights from "@/assets/community/arena_red_lights.jpg.asset.json";
import fans_celebrating from "@/assets/community/fans_celebrating.jpg.asset.json";
import giannis_fans from "@/assets/community/giannis_fans.jpg.asset.json";
import sloane_court from "@/assets/community/sloane_court.jpg.asset.json";
import dame_red_studio from "@/assets/community/dame_red_studio.jpg.asset.json";
import giannis_signing from "@/assets/community/giannis_signing.jpg.asset.json";
import baylorMark from "@/assets/community/baylor-athletics-gold.svg.asset.json";
import kyrie_court from "@/assets/athletes/kyrie-court.png.asset.json";
import kyrie_hoodie from "@/assets/athletes/kyrie-hoodie.png.asset.json";
import sloane_field from "@/assets/athletes/sloane-field.png.asset.json";
import sloane_nike from "@/assets/athletes/sloane-nike.png.asset.json";
import myron_fsu from "@/assets/athletes/myron-fsu.png.asset.json";
import myron_scrubs from "@/assets/athletes/myron-scrubs.png.asset.json";
import wade_green from "@/assets/athletes/wade-green.png.asset.json";
import wade_suit from "@/assets/athletes/wade-suit.webp.asset.json";
import chris_paul_okc from "@/assets/athletes/chris-paul-okc.png.asset.json";
import travis_kelce_portrait from "@/assets/travis_kelce_portrait.png.asset.json";
import travis_kelce_entrance from "@/assets/travis_kelce_entrance.png.asset.json";

/** Community photography — athletes, arenas and fans used only on the community screens. */
export const COMMUNITY_MEDIA = {
  dameStudio: dame_studio_green.url,
  dameRed: dame_red_studio.url,
  kyrieDrive: kyrie_drive.url,
  kyrieTour: kyrie_world_tour.url,
  sloaneForehand: sloane_forehand.url,
  sloaneCourt: sloane_court.url,
  arena: arena_red_lights.url,
  fans: fans_celebrating.url,
  giannisFans: giannis_fans.url,
  giannisSigning: giannis_signing.url,
  kyrieCourt: kyrie_court.url,
  kyrieHoodie: kyrie_hoodie.url,
  sloaneField: sloane_field.url,
  sloaneNike: sloane_nike.url,
  myronFsu: myron_fsu.url,
  myronScrubs: myron_scrubs.url,
  wadeGreen: wade_green.url,
  wadeSuit: wade_suit.url,
  chrisPaulOkc: chris_paul_okc.url,
  kelcePortrait: travis_kelce_portrait.url,
  kelceEntrance: travis_kelce_entrance.url,
};
const M = COMMUNITY_MEDIA;

/**
 * PlayersTV community data.
 *
 * Every number and appearance below is SAMPLE data: the community backend
 * (member counts, live activity, event listings, group rosters) does not exist
 * yet, so nothing here may be presented to fans as live. The UI shows the
 * DEMO_NOTICE chip wherever any of these values appear.
 *
 * Coordinates are real latitude/longitude so the globe places cities in the
 * correct geographic spots.
 */

export const PLAYERSTV_COMMUNITY_DEMO = true;
export const DEMO_NOTICE = "Demo data — sample community activity, not live numbers.";

export type MapMode = "heatmap" | "events" | "athletes";
export type CommunityTab = "community" | "events" | "circle" | "groups";
export type ExploreLevel = "global" | "country" | "city" | "venue";

export type CommunityCity = {
  id: string;
  name: string;
  region: string;
  country: string;
  countryCode: string;
  lat: number;
  lng: number;
  members: number;
  liveNow: number;
  eventsThisWeek: number;
  topSport: string;
  trending: string[];
};

export type CommunityEvent = {
  id: string;
  title: string;
  kind: "Meet & Greet" | "Pop-Up" | "Watch Party" | "Launch Event" | "Players Circle" | "Athlete Mixer" | "Virtual Live";
  athleteId?: string;
  virtual?: boolean;
  cityId: string;
  venue: string;
  date: string;
  time: string;
  guest: string;
  description: string;
  image: string;
  circleOnly?: boolean;
};

export type CommunityGroup = {
  id: string;
  name: string;
  members: number;
  blurb: string;
  image: string;
  myGroup?: boolean;
};

export const COMMUNITY_STATS = [
  { id: "members", value: "1.2M+", label: "Members", icon: "users" },
  { id: "live", value: "342", label: "Live Now", icon: "broadcast" },
  { id: "countries", value: "120+", label: "Countries", icon: "globe" },
  { id: "events", value: "58", label: "Events This Week", icon: "bolt" },
] as const;

export const COMMUNITY_CITIES: CommunityCity[] = [
  { id: "waco", name: "Waco", region: "Texas", country: "United States", countryCode: "US", lat: 31.55, lng: -97.15, members: 1842, liveNow: 96, eventsThisWeek: 3, topSport: "Basketball", trending: ["Baylor watch party", "Cultural pop-ups", "Bigger game talk"] },
  { id: "los-angeles", name: "Los Angeles", region: "California", country: "United States", countryCode: "US", lat: 34.05, lng: -118.24, members: 84210, liveNow: 412, eventsThisWeek: 7, topSport: "Basketball", trending: ["Creators night", "Gear drops", "Doc premieres"] },
  { id: "austin", name: "Austin", region: "Texas", country: "United States", countryCode: "US", lat: 30.27, lng: -97.74, members: 26400, liveNow: 148, eventsThisWeek: 4, topSport: "Football", trending: ["Live shows", "Food and culture", "Fan mixers"] },
  { id: "houston", name: "Houston", region: "Texas", country: "United States", countryCode: "US", lat: 29.76, lng: -95.37, members: 39800, liveNow: 204, eventsThisWeek: 5, topSport: "Football", trending: ["Launch nights", "Youth clinics", "Podcast taps"] },
  { id: "new-york", name: "New York", region: "New York", country: "United States", countryCode: "US", lat: 40.71, lng: -74.01, members: 91240, liveNow: 528, eventsThisWeek: 8, topSport: "Basketball", trending: ["Studio tapings", "Athlete Q&A", "Editorial drops"] },
  { id: "atlanta", name: "Atlanta", region: "Georgia", country: "United States", countryCode: "US", lat: 33.75, lng: -84.39, members: 44120, liveNow: 236, eventsThisWeek: 6, topSport: "Football", trending: ["Culture nights", "Creator meetups", "Game-day streams"] },
  { id: "chicago", name: "Chicago", region: "Illinois", country: "United States", countryCode: "US", lat: 41.88, lng: -87.63, members: 33870, liveNow: 172, eventsThisWeek: 4, topSport: "Basketball", trending: ["Neighborhood watch parties", "Youth hoops", "Fan clubs"] },
  { id: "dallas", name: "Dallas", region: "Texas", country: "United States", countryCode: "US", lat: 32.78, lng: -96.8, members: 30150, liveNow: 164, eventsThisWeek: 4, topSport: "Football", trending: ["Pop-up shops", "Tailgate talks", "Athlete mixers"] },
  { id: "kansas-city", name: "Kansas City", region: "Missouri", country: "United States", countryCode: "US", lat: 39.1, lng: -94.58, members: 22480, liveNow: 132, eventsThisWeek: 3, topSport: "Football", trending: ["Chiefs watch parties", "Tailgate culture", "Tight-end clinics"] },
  { id: "miami", name: "Miami", region: "Florida", country: "United States", countryCode: "US", lat: 25.76, lng: -80.19, members: 28940, liveNow: 188, eventsThisWeek: 5, topSport: "Basketball", trending: ["Beach workouts", "Music and culture", "Launch parties"] },
  { id: "toronto", name: "Toronto", region: "Ontario", country: "Canada", countryCode: "CA", lat: 43.65, lng: -79.38, members: 19870, liveNow: 108, eventsThisWeek: 3, topSport: "Basketball", trending: ["Hoop culture", "Fan clubs", "Documentary nights"] },
  { id: "mexico-city", name: "Mexico City", region: "CDMX", country: "Mexico", countryCode: "MX", lat: 19.43, lng: -99.13, members: 22410, liveNow: 132, eventsThisWeek: 3, topSport: "Football", trending: ["Fútbol nights", "Boxing culture", "Fan meetups"] },
  { id: "london", name: "London", region: "England", country: "United Kingdom", countryCode: "GB", lat: 51.51, lng: -0.13, members: 27650, liveNow: 156, eventsThisWeek: 4, topSport: "Football", trending: ["Premier match streams", "Creator collabs", "Soccer culture"] },
  { id: "lagos", name: "Lagos", region: "Lagos State", country: "Nigeria", countryCode: "NG", lat: 6.52, lng: 3.38, members: 31220, liveNow: 214, eventsThisWeek: 4, topSport: "Football", trending: ["Afrobeats and sport", "Hoops clinics", "Fan watch parties"] },
  { id: "johannesburg", name: "Johannesburg", region: "Gauteng", country: "South Africa", countryCode: "ZA", lat: -26.2, lng: 28.05, members: 14380, liveNow: 88, eventsThisWeek: 2, topSport: "Football", trending: ["Rugby talk", "Youth sport", "Creator spotlights"] },
  { id: "tokyo", name: "Tokyo", region: "Kantō", country: "Japan", countryCode: "JP", lat: 35.68, lng: 139.69, members: 12960, liveNow: 74, eventsThisWeek: 2, topSport: "Baseball", trending: ["Basketball growth", "Design and gear", "Athlete visits"] },
  { id: "sydney", name: "Sydney", region: "New South Wales", country: "Australia", countryCode: "AU", lat: -33.87, lng: 151.21, members: 9840, liveNow: 52, eventsThisWeek: 2, topSport: "Rugby", trending: ["Surf and sport", "Fan clubs", "Live watch parties"] },
  { id: "rio", name: "Rio de Janeiro", region: "Rio de Janeiro", country: "Brazil", countryCode: "BR", lat: -22.91, lng: -43.17, members: 18730, liveNow: 118, eventsThisWeek: 3, topSport: "Football", trending: ["Futsal culture", "Carnival sport", "Fan mixers"] },
  { id: "paris", name: "Paris", region: "Île-de-France", country: "France", countryCode: "FR", lat: 48.86, lng: 2.35, members: 16420, liveNow: 96, eventsThisWeek: 3, topSport: "Football", trending: ["Basketball nights", "Fashion and sport", "Athlete Q&A"] },
  { id: "seattle", name: "Seattle", region: "Washington", country: "United States", countryCode: "US", lat: 47.61, lng: -122.33, members: 14820, liveNow: 84, eventsThisWeek: 2, topSport: "Football", trending: ["Rain-city hoops", "Coffee and culture", "Fan mixers"] },
  { id: "portland", name: "Portland", region: "Oregon", country: "United States", countryCode: "US", lat: 45.52, lng: -122.68, members: 17400, liveNow: 102, eventsThisWeek: 3, topSport: "Basketball", trending: ["Rip City nights", "Sneaker culture", "Watch parties"] },
  { id: "milwaukee", name: "Milwaukee", region: "Wisconsin", country: "United States", countryCode: "US", lat: 43.04, lng: -87.91, members: 15200, liveNow: 91, eventsThisWeek: 2, topSport: "Basketball", trending: ["Deer district", "Signing days", "Youth hoops"] },
  { id: "boston", name: "Boston", region: "Massachusetts", country: "United States", countryCode: "US", lat: 42.36, lng: -71.06, members: 21900, liveNow: 120, eventsThisWeek: 3, topSport: "Basketball", trending: ["Garden nights", "Banner talk", "Fan clubs"] },
  { id: "vancouver", name: "Vancouver", region: "British Columbia", country: "Canada", countryCode: "CA", lat: 49.28, lng: -123.12, members: 8700, liveNow: 44, eventsThisWeek: 1, topSport: "Hockey", trending: ["Ice and hoops", "Creator meetups", "Outdoor runs"] },
  { id: "buenos-aires", name: "Buenos Aires", region: "CABA", country: "Argentina", countryCode: "AR", lat: -34.6, lng: -58.38, members: 13900, liveNow: 86, eventsThisWeek: 2, topSport: "Football", trending: ["Superclásico", "Street football", "Tango and sport"] },
  { id: "madrid", name: "Madrid", region: "Madrid", country: "Spain", countryCode: "ES", lat: 40.42, lng: -3.7, members: 15600, liveNow: 92, eventsThisWeek: 2, topSport: "Football", trending: ["Derbi nights", "Basketball Europe", "Fan mixers"] },
  { id: "berlin", name: "Berlin", region: "Berlin", country: "Germany", countryCode: "DE", lat: 52.52, lng: 13.4, members: 11300, liveNow: 66, eventsThisWeek: 2, topSport: "Football", trending: ["Club culture", "Streetball", "Creator studios"] },
  { id: "milan", name: "Milan", region: "Lombardy", country: "Italy", countryCode: "IT", lat: 45.46, lng: 9.19, members: 9800, liveNow: 58, eventsThisWeek: 1, topSport: "Football", trending: ["Fashion and sport", "Derby della Madonnina", "Gear drops"] },
  { id: "dubai", name: "Dubai", region: "Dubai", country: "UAE", countryCode: "AE", lat: 25.2, lng: 55.27, members: 12400, liveNow: 74, eventsThisWeek: 2, topSport: "Football", trending: ["Desert runs", "Fight nights", "Luxury pop-ups"] },
  { id: "cairo", name: "Cairo", region: "Cairo", country: "Egypt", countryCode: "EG", lat: 30.04, lng: 31.24, members: 10600, liveNow: 61, eventsThisWeek: 1, topSport: "Football", trending: ["Derby talk", "Youth football", "Watch parties"] },
  { id: "nairobi", name: "Nairobi", region: "Nairobi", country: "Kenya", countryCode: "KE", lat: -1.29, lng: 36.82, members: 9200, liveNow: 55, eventsThisWeek: 1, topSport: "Running", trending: ["Marathon culture", "Track stars", "Community runs"] },
  { id: "mumbai", name: "Mumbai", region: "Maharashtra", country: "India", countryCode: "IN", lat: 19.08, lng: 72.88, members: 16800, liveNow: 98, eventsThisWeek: 2, topSport: "Cricket", trending: ["Cricket nights", "Basketball growth", "Fan clubs"] },
  { id: "seoul", name: "Seoul", region: "Seoul", country: "South Korea", countryCode: "KR", lat: 37.57, lng: 126.98, members: 11800, liveNow: 70, eventsThisWeek: 2, topSport: "Baseball", trending: ["K-culture and sport", "Esports crossover", "Gear drops"] },
  { id: "manila", name: "Manila", region: "Metro Manila", country: "Philippines", countryCode: "PH", lat: 14.6, lng: 120.98, members: 19400, liveNow: 126, eventsThisWeek: 2, topSport: "Basketball", trending: ["Hoops obsession", "World tour stops", "Fan meetups"] },
];

export const COMMUNITY_EVENTS: CommunityEvent[] = [
  { id: "circle-night-la", title: "Players Circle Night", kind: "Players Circle", cityId: "los-angeles", venue: "Downtown LA theater", date: "2026-11-20", time: "7:00 PM", guest: "Special guest — announcement coming", description: "An intimate evening for Players Circle members with an athlete-hosted conversation, first look at upcoming shows, and member giveaways.", image: M.arena, circleOnly: true },
  { id: "athlete-mixer-austin", title: "Athlete Mixer", kind: "Athlete Mixer", cityId: "austin", venue: "East Austin event space", date: "2026-11-28", time: "6:30 PM", guest: "PlayersTV creators", description: "Fans and athletes share stories over food and music, with live podcast recording and a community Q&A.", image: M.kyrieTour },
  { id: "launch-houston", title: "Launch Event", kind: "Launch Event", cityId: "houston", venue: "Midtown arena", date: "2026-12-05", time: "7:30 PM", guest: "PlayersTV team", description: "A network launch night with a live stream, athlete appearances, and premieres from the PlayersTV slate.", image: M.giannisFans },
  { id: "waco-watch-party", title: "Watch Party: Big Game Night", kind: "Watch Party", cityId: "waco", venue: "Brazos community hall", date: "2026-11-14", time: "6:00 PM", guest: "Local hosts", description: "A neighborhood watch party with pregame talk, half-time giveaways, and a fan chat after the final whistle.", image: M.fans },
  { id: "nyc-meet-greet", title: "Meet & Greet: Athlete Q&A", kind: "Meet & Greet", cityId: "new-york", venue: "SoHo studio", date: "2026-12-12", time: "5:00 PM", guest: "Special guest — announcement coming", description: "An open conversation with an athlete about life beyond the game, with fan questions taken from the community.", image: M.dameRed },
  { id: "atlanta-pop-up", title: "Gear Pop-Up", kind: "Pop-Up", cityId: "atlanta", venue: "Westside market hall", date: "2026-11-22", time: "12:00 PM", guest: "PlayersTV creators", description: "A limited-run pop-up with gear drops, custom printing, and a creator signing table.", image: M.sloaneCourt },
  { id: "chicago-tailgate", title: "Tailgate Talk & Stream", kind: "Watch Party", cityId: "chicago", venue: "Neighborhood park field", date: "2026-11-15", time: "1:00 PM", guest: "Local hosts", description: "An outdoor gathering with live commentary, youth clinic, and a community stream of the afternoon game.", image: M.kyrieDrive },
  { id: "miami-launch", title: "Launch Party: Season Drop", kind: "Launch Event", cityId: "miami", venue: "Wynwood warehouse", date: "2026-12-19", time: "8:00 PM", guest: "PlayersTV team", description: "A launch party for new PlayersTV programming with music, athlete appearances, and member check-in.", image: M.giannisSigning, circleOnly: true },
  { id: "london-fan-club", title: "Fan Club Night", kind: "Athlete Mixer", cityId: "london", venue: "Shoreditch venue", date: "2026-11-26", time: "7:00 PM", guest: "PlayersTV creators", description: "A fan club night with a live Q&A, community awards, and a preview of upcoming athlete-led shows.", image: M.sloaneForehand },
  { id: "lagos-clinic", title: "Youth Hoops Clinic", kind: "Pop-Up", cityId: "lagos", venue: "Island sports court", date: "2026-11-30", time: "10:00 AM", guest: "Coaching crew", description: "A free youth clinic with skills stations, a community game, and gear giveaways for local fans.", image: M.dameStudio },
  { id: "toronto-doc-night", title: "Documentary Night", kind: "Watch Party", cityId: "toronto", venue: "King West cinema", date: "2026-12-03", time: "6:30 PM", guest: "PlayersTV team", description: "A screening night of athlete-led documentaries followed by a community discussion.", image: M.arena },
  { id: "mexico-mixer", title: "Fútbol y Cultura Mixer", kind: "Athlete Mixer", cityId: "mexico-city", venue: "Reforma social club", date: "2026-12-08", time: "8:00 PM", guest: "PlayersTV creators", description: "A bilingual mixer pairing match talk with music, food, and creator meetups.", image: M.kyrieTour },
  { id: "la-skills", title: "Skills Lab with the Pros", kind: "Pop-Up", cityId: "los-angeles", venue: "Venice Beach courts", date: "2026-11-21", time: "10:00 AM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Venice Beach courts with athlete moments, fan games and member giveaways.", image: M.kyrieDrive },
  { id: "la-premiere", title: "Doc Premiere Watch Party", kind: "Watch Party", cityId: "los-angeles", venue: "Hollywood screening room", date: "2026-12-02", time: "8:00 PM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Hollywood screening room with athlete moments, fan games and member giveaways.", image: M.arena },
  { id: "nyc-garden", title: "Garden Night Watch Party", kind: "Watch Party", cityId: "new-york", venue: "Midtown sports lounge", date: "2026-11-19", time: "7:30 PM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Midtown sports lounge with athlete moments, fan games and member giveaways.", image: M.fans },
  { id: "nyc-sneaker", title: "Sneaker Drop Pop-Up", kind: "Pop-Up", cityId: "new-york", venue: "Lower East Side gallery", date: "2026-11-29", time: "11:00 AM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Lower East Side gallery with athlete moments, fan games and member giveaways.", image: M.kyrieTour },
  { id: "atl-mixer", title: "Culture Night Mixer", kind: "Athlete Mixer", cityId: "atlanta", venue: "Old Fourth Ward loft", date: "2026-12-06", time: "7:00 PM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Old Fourth Ward loft with athlete moments, fan games and member giveaways.", image: M.dameRed },
  { id: "houston-clinic", title: "Youth Football Clinic", kind: "Pop-Up", cityId: "houston", venue: "Third Ward stadium", date: "2026-11-23", time: "9:00 AM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Third Ward stadium with athlete moments, fan games and member giveaways.", image: M.giannisSigning },
  { id: "dallas-signing", title: "Autograph Signing Day", kind: "Meet & Greet", cityId: "dallas", venue: "Deep Ellum hall", date: "2026-11-27", time: "2:00 PM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Deep Ellum hall with athlete moments, fan games and member giveaways.", image: M.giannisSigning },
  { id: "austin-run", title: "Sunrise Community Run", kind: "Pop-Up", cityId: "austin", venue: "Lady Bird Lake trail", date: "2026-12-07", time: "7:00 AM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Lady Bird Lake trail with athlete moments, fan games and member giveaways.", image: M.sloaneCourt },
  { id: "waco-mixer", title: "Baylor Alumni Mixer", kind: "Athlete Mixer", cityId: "waco", venue: "Downtown Waco rooftop", date: "2026-11-24", time: "6:30 PM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Downtown Waco rooftop with athlete moments, fan games and member giveaways.", image: M.dameStudio },
  { id: "chicago-hoops", title: "Westside Hoops Night", kind: "Watch Party", cityId: "chicago", venue: "United Center district bar", date: "2026-12-10", time: "7:00 PM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at United Center district bar with athlete moments, fan games and member giveaways.", image: M.kyrieDrive },
  { id: "miami-tennis", title: "Tennis Clinic & Q&A", kind: "Meet & Greet", cityId: "miami", venue: "Key Biscayne courts", date: "2026-11-30", time: "9:30 AM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Key Biscayne courts with athlete moments, fan games and member giveaways.", image: M.sloaneForehand },
  { id: "toronto-raptors", title: "North Side Watch Party", kind: "Watch Party", cityId: "toronto", venue: "Scotiabank square", date: "2026-11-18", time: "7:30 PM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Scotiabank square with athlete moments, fan games and member giveaways.", image: M.fans },
  { id: "mexico-boxing", title: "Fight Night Live", kind: "Watch Party", cityId: "mexico-city", venue: "Roma Norte arena bar", date: "2026-11-28", time: "9:00 PM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Roma Norte arena bar with athlete moments, fan games and member giveaways.", image: M.arena },
  { id: "london-five", title: "Five-a-Side Fan Cup", kind: "Pop-Up", cityId: "london", venue: "Hackney Marshes", date: "2026-12-13", time: "11:00 AM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Hackney Marshes with athlete moments, fan games and member giveaways.", image: M.giannisFans },
  { id: "paris-mixer", title: "Paris Basketball Mixer", kind: "Athlete Mixer", cityId: "paris", venue: "Le Marais studio", date: "2026-12-04", time: "8:00 PM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Le Marais studio with athlete moments, fan games and member giveaways.", image: M.dameRed },
  { id: "paris-meet", title: "Meet the Athlete", kind: "Meet & Greet", cityId: "paris", venue: "Champs-Élysées store", date: "2026-11-25", time: "4:00 PM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Champs-Élysées store with athlete moments, fan games and member giveaways.", image: M.giannisFans },
  { id: "lagos-watch", title: "Afrobeats & Football Night", kind: "Watch Party", cityId: "lagos", venue: "Victoria Island lounge", date: "2026-12-11", time: "8:00 PM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Victoria Island lounge with athlete moments, fan games and member giveaways.", image: M.fans },
  { id: "joburg-rugby", title: "Rugby & Braai Day", kind: "Watch Party", cityId: "johannesburg", venue: "Soweto fan park", date: "2026-11-22", time: "1:00 PM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Soweto fan park with athlete moments, fan games and member giveaways.", image: M.arena },
  { id: "tokyo-tour", title: "World Tour Tokyo Stop", kind: "Launch Event", cityId: "tokyo", venue: "Shibuya arena", date: "2026-12-14", time: "6:00 PM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Shibuya arena with athlete moments, fan games and member giveaways.", image: M.kyrieTour },
  { id: "sydney-surf", title: "Surf & Sport Morning", kind: "Pop-Up", cityId: "sydney", venue: "Bondi Beach", date: "2026-12-01", time: "7:00 AM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Bondi Beach with athlete moments, fan games and member giveaways.", image: M.sloaneCourt },
  { id: "rio-futsal", title: "Futsal Street Cup", kind: "Pop-Up", cityId: "rio", venue: "Copacabana courts", date: "2026-11-29", time: "4:00 PM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Copacabana courts with athlete moments, fan games and member giveaways.", image: M.giannisFans },
  { id: "seattle-meet", title: "Rain City Meet & Greet", kind: "Meet & Greet", cityId: "seattle", venue: "Capitol Hill studio", date: "2026-12-03", time: "6:00 PM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Capitol Hill studio with athlete moments, fan games and member giveaways.", image: M.giannisSigning },
  { id: "portland-ripcity", title: "Rip City Fan Night", kind: "Players Circle", cityId: "portland", venue: "Moda Center plaza", date: "2026-11-20", time: "7:00 PM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Moda Center plaza with athlete moments, fan games and member giveaways.", image: M.dameRed, circleOnly: true },
  { id: "portland-signing", title: "Signing & Shootaround", kind: "Meet & Greet", cityId: "portland", venue: "Pearl District gym", date: "2026-12-09", time: "5:00 PM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Pearl District gym with athlete moments, fan games and member giveaways.", image: M.dameStudio },
  { id: "milwaukee-deer", title: "Deer District Watch Party", kind: "Watch Party", cityId: "milwaukee", venue: "Deer District plaza", date: "2026-11-26", time: "7:00 PM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Deer District plaza with athlete moments, fan games and member giveaways.", image: M.giannisFans },
  { id: "milwaukee-signing", title: "Community Signing Table", kind: "Meet & Greet", cityId: "milwaukee", venue: "Third Ward market", date: "2026-12-05", time: "12:00 PM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Third Ward market with athlete moments, fan games and member giveaways.", image: M.giannisSigning },
  { id: "boston-garden", title: "Green Night Mixer", kind: "Athlete Mixer", cityId: "boston", venue: "Seaport hall", date: "2026-12-08", time: "7:00 PM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Seaport hall with athlete moments, fan games and member giveaways.", image: M.fans },
  { id: "vancouver-run", title: "Seawall Fan Run", kind: "Pop-Up", cityId: "vancouver", venue: "Stanley Park", date: "2026-11-29", time: "8:00 AM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Stanley Park with athlete moments, fan games and member giveaways.", image: M.sloaneCourt },
  { id: "ba-superclasico", title: "Superclásico Watch Party", kind: "Watch Party", cityId: "buenos-aires", venue: "Palermo bar", date: "2026-12-06", time: "5:00 PM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Palermo bar with athlete moments, fan games and member giveaways.", image: M.arena },
  { id: "madrid-derbi", title: "Derbi Night Live", kind: "Watch Party", cityId: "madrid", venue: "Malasaña club", date: "2026-11-30", time: "9:00 PM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Malasaña club with athlete moments, fan games and member giveaways.", image: M.fans },
  { id: "berlin-street", title: "Streetball Jam", kind: "Pop-Up", cityId: "berlin", venue: "Kreuzberg courts", date: "2026-12-12", time: "3:00 PM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Kreuzberg courts with athlete moments, fan games and member giveaways.", image: M.kyrieDrive },
  { id: "milan-fashion", title: "Fashion x Sport Launch", kind: "Launch Event", cityId: "milan", venue: "Brera showroom", date: "2026-12-10", time: "7:30 PM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Brera showroom with athlete moments, fan games and member giveaways.", image: M.sloaneForehand },
  { id: "dubai-fight", title: "Fight Night Lounge", kind: "Players Circle", cityId: "dubai", venue: "Downtown sky lounge", date: "2026-12-15", time: "9:00 PM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Downtown sky lounge with athlete moments, fan games and member giveaways.", image: M.arena, circleOnly: true },
  { id: "cairo-derby", title: "Cairo Derby Screening", kind: "Watch Party", cityId: "cairo", venue: "Zamalek club", date: "2026-12-02", time: "8:00 PM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Zamalek club with athlete moments, fan games and member giveaways.", image: M.fans },
  { id: "nairobi-run", title: "Champions Track Session", kind: "Pop-Up", cityId: "nairobi", venue: "Nyayo stadium", date: "2026-11-27", time: "6:30 AM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Nyayo stadium with athlete moments, fan games and member giveaways.", image: M.sloaneCourt },
  { id: "mumbai-cricket", title: "Cricket & Hoops Night", kind: "Athlete Mixer", cityId: "mumbai", venue: "Bandra rooftop", date: "2026-12-04", time: "7:00 PM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Bandra rooftop with athlete moments, fan games and member giveaways.", image: M.giannisFans },
  { id: "seoul-tour", title: "Seoul Fan Festival", kind: "Launch Event", cityId: "seoul", venue: "Gangnam hall", date: "2026-12-13", time: "5:00 PM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Gangnam hall with athlete moments, fan games and member giveaways.", image: M.kyrieTour },
  { id: "manila-tour", title: "World Tour Manila", kind: "Launch Event", cityId: "manila", venue: "Mall of Asia arena", date: "2026-12-16", time: "7:00 PM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Mall of Asia arena with athlete moments, fan games and member giveaways.", image: M.kyrieTour },
  { id: "manila-clinic", title: "Manila Hoops Clinic", kind: "Pop-Up", cityId: "manila", venue: "Quezon City court", date: "2026-12-17", time: "9:00 AM", guest: "Special guest — announcement coming", description: "A sample PlayersTV community gathering at Quezon City court with athlete moments, fan games and member giveaways.", image: M.kyrieDrive },
  { id: "v-dame-film", title: "Dame Time: Live Film Room", kind: "Virtual Live", virtual: true, athleteId: "damian-lillard", cityId: "portland", venue: "Live on PlayersTV", date: "2026-11-18", time: "8:00 PM", guest: "Damian Lillard", description: "Dame breaks down his best clutch moments live, answers fan questions in chat and drops a surprise giveaway.", image: M.dameRed },
  { id: "v-sloane-clinic", title: "Serve & Chill: Virtual Clinic", kind: "Virtual Live", virtual: true, athleteId: "sloane-stephens", cityId: "miami", venue: "Live on PlayersTV", date: "2026-11-21", time: "11:00 AM", guest: "Sloane Stephens", description: "A live tennis clinic and Q&A — tips on serve, footwork and the mental game, streamed from Florida.", image: M.sloaneCourt },
  { id: "v-kyrie-handles", title: "Handles With Kyrie", kind: "Virtual Live", virtual: true, athleteId: "kyrie-irving", cityId: "dallas", venue: "Live on PlayersTV", date: "2026-11-22", time: "6:00 PM", guest: "Kyrie Irving", description: "Live ball-handling session — fans submit drills, Kyrie reacts and picks the best clip of the night.", image: M.kyrieDrive },
  { id: "v-cp3-hbcu", title: "CP3 HBCU Night Live", kind: "Virtual Live", virtual: true, athleteId: "chris-paul", cityId: "los-angeles", venue: "Live on PlayersTV", date: "2026-11-24", time: "7:30 PM", guest: "Chris Paul", description: "Chris Paul hosts HBCU students and alumni for a live conversation on leadership, business and the game.", image: M.arena },
  { id: "v-wade-legacy", title: "Wade's World: Watch Party", kind: "Virtual Live", virtual: true, athleteId: "dwyane-wade", cityId: "miami", venue: "Live on PlayersTV", date: "2026-11-26", time: "7:00 PM", guest: "Dwyane Wade", description: "Rewatch a classic Heat game with D-Wade's live commentary, fan polls and behind-the-scenes stories.", image: M.fans },
  { id: "v-kelce-tailgate", title: "Kelce's Tailgate Live", kind: "Virtual Live", virtual: true, athleteId: "travis-kelce", cityId: "kansas-city", venue: "Live on PlayersTV", date: "2026-11-27", time: "6:30 PM", guest: "Travis Kelce", description: "Travis hosts a live tailgate from Kansas City — game predictions, fan questions and a signed-jersey giveaway.", image: M.kelceEntrance },
  { id: "kelce-kc-clinic", title: "Kelce Youth Tight-End Clinic", kind: "Pop-Up", athleteId: "travis-kelce", cityId: "kansas-city", venue: "GEHA Field community field", date: "2026-12-12", time: "10:00 AM", guest: "Travis Kelce", description: "A free youth clinic with Travis — routes, hands drills and photos for every kid.", image: M.kelcePortrait },
  { id: "v-trivia", title: "Players Circle Trivia Night", kind: "Virtual Live", virtual: true, cityId: "new-york", venue: "Live on PlayersTV", date: "2026-11-19", time: "9:00 PM", guest: "PlayersTV hosts", description: "Live sports trivia with a real-time leaderboard — top three win signed gear.", image: M.giannisFans, circleOnly: true },
  { id: "v-draft", title: "Mock Draft Live Room", kind: "Virtual Live", virtual: true, cityId: "atlanta", venue: "Live on PlayersTV", date: "2026-12-02", time: "8:00 PM", guest: "PlayersTV analysts", description: "Fans make picks live, vote in real time and argue it out with the analysts.", image: M.giannisSigning },
  { id: "dame-rip-city", title: "Rip City Community Night", kind: "Meet & Greet", athleteId: "damian-lillard", cityId: "portland", venue: "Moda Center plaza", date: "2026-11-29", time: "5:00 PM", guest: "Damian Lillard", description: "Photos, signed posters and a live Dame Time Q&A with Portland fans.", image: M.dameStudio },
  { id: "kyrie-dallas-camp", title: "Kyrie Youth Court Day", kind: "Pop-Up", athleteId: "kyrie-irving", cityId: "dallas", venue: "Deep Ellum court", date: "2026-12-06", time: "10:00 AM", guest: "Kyrie Irving", description: "A free youth clinic and court dedication with Kyrie and local coaches.", image: M.kyrieTour },
  { id: "cp3-la-mixer", title: "Point God Mixer", kind: "Athlete Mixer", athleteId: "chris-paul", cityId: "los-angeles", venue: "Arts District loft", date: "2026-12-03", time: "7:00 PM", guest: "Chris Paul", description: "An evening with CP3 on entrepreneurship, ownership and life after the whistle.", image: M.arena },
  { id: "wade-miami-popup", title: "Way of Wade Pop-Up", kind: "Pop-Up", athleteId: "dwyane-wade", cityId: "miami", venue: "Wynwood walls", date: "2026-12-05", time: "2:00 PM", guest: "Dwyane Wade", description: "Sneakers, art and a surprise appearance — Miami culture all afternoon.", image: M.fans },
  { id: "sloane-miami-day", title: "Foundation Tennis Day", kind: "Meet & Greet", athleteId: "sloane-stephens", cityId: "miami", venue: "Crandon Park tennis center", date: "2026-12-12", time: "9:00 AM", guest: "Sloane Stephens", description: "Hit with Sloane and support the Sloane Stephens Foundation youth program.", image: M.sloaneForehand },
  { id: "giannis-mke", title: "Deer District Signing", kind: "Meet & Greet", athleteId: "giannis", cityId: "milwaukee", venue: "Deer District", date: "2026-12-07", time: "4:00 PM", guest: "Giannis Antetokounmpo", description: "Autographs and photos with Giannis — first 300 fans get a wristband.", image: M.giannisSigning },
  { id: "lsu-watch-houston", title: "LSU Alumni Watch Party", kind: "Watch Party", cityId: "houston", venue: "Midtown sports bar", date: "2026-11-21", time: "6:00 PM", guest: "LSU fan group", description: "Geaux Tigers — purple and gold watch party with trivia and prizes.", image: M.giannisFans },
  { id: "texas-austin-tailgate", title: "Longhorns Tailgate", kind: "Watch Party", cityId: "austin", venue: "Near DKR stadium", date: "2026-11-27", time: "11:00 AM", guest: "Texas fan group", description: "Hook 'em — tailgate food, music and a big-screen watch party.", image: M.fans },
  { id: "baylor-hoops-night", title: "Baylor Hoops Night", kind: "Watch Party", cityId: "waco", venue: "Downtown Waco", date: "2026-11-20", time: "7:00 PM", guest: "Baylor fan group", description: "Sic 'em — watch the Bears with fellow fans, with alumni giveaways.", image: M.arena },
];

export const COMMUNITY_GROUPS: CommunityGroup[] = [
  { id: "football-fans", name: "Football Fans", members: 32400, blurb: "Game-day talk, film threads, and watch parties from fans who never sit down.", image: M.giannisFans, myGroup: true },
  { id: "creators", name: "Creators", members: 18700, blurb: "Editing, camera, and storytelling help for fans making PlayersTV content.", image: M.fans, myGroup: true },
  { id: "baylor", name: "Baylor", members: 4200, blurb: "Baylor-connected fans sharing game days, alumni stories, and local events.", image: baylorMark.url, myGroup: true },
  { id: "basketball", name: "Basketball", members: 27100, blurb: "Scores, highlights, and honest takes on the games that matter.", image: M.sloaneCourt },
  { id: "music-culture", name: "Music & Culture", members: 19800, blurb: "Where sport meets sound — playlists, artists, and culture moments.", image: M.kyrieDrive },
  { id: "athlete-news", name: "Athlete News", members: 15600, blurb: "Verified announcements, appearances, and league news in one feed.", image: M.giannisSigning },
  { id: "local-events-tx", name: "Local Events (TX)", members: 8900, blurb: "Texas meet-ups, pop-ups, and watch parties happening near you.", image: M.sloaneForehand },
  { id: "athlete-fan-clubs", name: "Athlete Fan Clubs", members: 11200, blurb: "Clubs built around the athletes you follow, with member-only threads.", image: M.dameStudio },
  { id: "playerstv-creators", name: "PlayersTV Creators", members: 6400, blurb: "A workspace for fans pitching, filming, and shipping original shows.", image: M.arena },
];

export const CIRCLE_BENEFITS = [
  { id: "early-access", title: "Early Access", body: "See shows, drops, and tickets before the public.", icon: "bolt" },
  { id: "exclusive-events", title: "Exclusive Events", body: "Member-only nights, Q&As, and athlete experiences.", icon: "crown" },
  { id: "giveaways", title: "Giveaways", body: "Gear, tickets, and signed items for eligible members.", icon: "gift" },
  { id: "special-content", title: "Special Content", body: "Behind-the-scenes cuts and extended athlete conversations.", icon: "video" },
] as const;

export const CIRCLE_EXPERIENCES = [
  { id: "private-night", title: "Private Circle Night", body: "A small-group evening with an athlete host and live Q&A.", image: M.kyrieTour },
  { id: "film-club", title: "Film Club Screening", body: "Early screenings of athlete-led documentaries with director talk.", image: M.giannisFans },
  { id: "wellness-session", title: "Wellness Session", body: "A guided session on recovery, nutrition, and mental health.", image: M.fans },
];

export const CIRCLE_GIVEAWAYS = [
  { id: "jersey", prize: "Signed PlayersTV jersey", eligibility: "Members since before Nov 1", deadline: "Nov 25" },
  { id: "tickets", prize: "Two Circle Night tickets", eligibility: "Any active member", deadline: "Nov 18" },
  { id: "kit", prize: "Creator kit (mic + light)", eligibility: "Creators group members", deadline: "Dec 2" },
];

export const TRENDING_TOPICS = [
  { id: "athlete-qa", title: "Athlete Q&A", posts: 12400, image: M.dameRed, icon: "chat" },
  { id: "gear-drops", title: "Gear Drops", posts: 6800, image: M.sloaneCourt, icon: "bag" },
  { id: "event-reactions", title: "Event Reactions", posts: 9100, image: M.kyrieDrive, icon: "flame" },
  { id: "sports-talk", title: "Trending Sports Conversations", posts: 15200, image: M.giannisSigning, icon: "chat" },
  { id: "fan-highlights", title: "Fan Highlights", posts: 7300, image: M.sloaneForehand, icon: "star" },
  { id: "exclusive-content", title: "Exclusive Athlete Content", posts: 5600, image: M.dameStudio, icon: "video" },
];

export const EVENT_FILTERS = ["All", "Near You", "Virtual", "Athletes", "Pop-Ups", "Players Circle"] as const;
export const MAP_MODES = [
  { id: "heatmap" as const, label: "Global Heatmap", icon: "chart" },
  { id: "events" as const, label: "Events Map", icon: "pin" },
  { id: "athletes" as const, label: "Athletes Near You", icon: "send" },
];

export function cityById(id: string | null): CommunityCity | undefined {
  return COMMUNITY_CITIES.find(c => c.id === id);
}

export function eventsForCity(cityId: string): CommunityEvent[] {
  return COMMUNITY_EVENTS.filter(e => e.cityId === cityId);
}

export function groupsForCity(cityId: string): CommunityGroup[] {
  const city = cityById(cityId);
  if (!city) return [];
  const local = COMMUNITY_GROUPS.find(g => g.id === "local-events-tx");
  const sports = COMMUNITY_GROUPS.filter(g => g.name === city.topSport || g.id === "athlete-fan-clubs");
  return [...sports, ...(local && city.countryCode === "US" ? [local] : [])].slice(0, 4);
}

export function trendingForCity(cityId: string): string[] {
  return cityById(cityId)?.trending ?? [];
}

/** Great-circle distance in kilometres; used for the "Near You" ordering. */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const toRad = (v: number) => (v * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(6371 * 2 * Math.asin(Math.sqrt(h)));
}

/** Zoom drives what the globe reveals: whole world, then country, then city, then venues. */
export function levelForZoom(zoom: number): ExploreLevel {
  if (zoom > 2.6) return "venue";
  if (zoom > 1.9) return "city";
  if (zoom > 1.35) return "country";
  return "global";
}

export function formatCount(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(n);
}
