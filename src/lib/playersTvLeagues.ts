import { COMMUNITY_MEDIA as M, distanceKm, type CommunityGroup } from "./playersTvCommunity";

/**
 * Sports team groups and athlete profiles for the PlayersTV community.
 * Team names and home cities are real; member and follower counts are SAMPLE data.
 */

export type GroupLeague = "College" | "NBA" | "NFL" | "MLB" | "NHL" | "WNBA" | "MLS" | "Community";
export type TeamGroup = CommunityGroup & { league: GroupLeague; abbr: string; color: string; logo?: string; place: string; lat: number; lng: number };

const PLACES: Record<string, [string, number, number]> = {
  atl: ["Atlanta, GA", 33.75, -84.39], bos: ["Boston, MA", 42.36, -71.06], bkn: ["Brooklyn, NY", 40.68, -73.94], nyc: ["New York, NY", 40.71, -74.01],
  clt: ["Charlotte, NC", 35.23, -80.84], chi: ["Chicago, IL", 41.88, -87.63], cle: ["Cleveland, OH", 41.5, -81.69], dal: ["Dallas, TX", 32.78, -96.8],
  den: ["Denver, CO", 39.74, -104.99], det: ["Detroit, MI", 42.33, -83.05], sf: ["San Francisco, CA", 37.77, -122.42], hou: ["Houston, TX", 29.76, -95.37],
  ind: ["Indianapolis, IN", 39.77, -86.16], la: ["Los Angeles, CA", 34.05, -118.24], mem: ["Memphis, TN", 35.15, -90.05], mia: ["Miami, FL", 25.76, -80.19],
  mil: ["Milwaukee, WI", 43.04, -87.91], min: ["Minneapolis, MN", 44.98, -93.27], no: ["New Orleans, LA", 29.95, -90.07], okc: ["Oklahoma City, OK", 35.47, -97.52],
  orl: ["Orlando, FL", 28.54, -81.38], phi: ["Philadelphia, PA", 39.95, -75.17], phx: ["Phoenix, AZ", 33.45, -112.07], por: ["Portland, OR", 45.52, -122.68],
  sac: ["Sacramento, CA", 38.58, -121.49], sa: ["San Antonio, TX", 29.42, -98.49], tor: ["Toronto, ON", 43.65, -79.38], slc: ["Salt Lake City, UT", 40.76, -111.89],
  dc: ["Washington, DC", 38.9, -77.04], bal: ["Baltimore, MD", 39.29, -76.61], buf: ["Buffalo, NY", 42.89, -78.88], cin: ["Cincinnati, OH", 39.1, -84.51],
  gb: ["Green Bay, WI", 44.51, -88.02], jax: ["Jacksonville, FL", 30.33, -81.66], kc: ["Kansas City, MO", 39.1, -94.58], lv: ["Las Vegas, NV", 36.17, -115.14],
  ne: ["Foxborough, MA", 42.09, -71.26], pit: ["Pittsburgh, PA", 40.44, -80.0], sea: ["Seattle, WA", 47.61, -122.33], tb: ["Tampa, FL", 27.95, -82.46],
  nsh: ["Nashville, TN", 36.16, -86.78], ari: ["Phoenix, AZ", 33.45, -112.07], sd: ["San Diego, CA", 32.72, -117.16], stl: ["St. Louis, MO", 38.63, -90.2],
  col: ["Columbus, OH", 39.96, -83.0], cgy: ["Calgary, AB", 51.05, -114.07], edm: ["Edmonton, AB", 53.55, -113.49], mtl: ["Montréal, QC", 45.5, -73.57],
  ott: ["Ottawa, ON", 45.42, -75.7], van: ["Vancouver, BC", 49.28, -123.12], wpg: ["Winnipeg, MB", 49.9, -97.14], ral: ["Raleigh, NC", 35.78, -78.64],
  aus: ["Austin, TX", 30.27, -97.74], waco: ["Waco, TX", 31.55, -97.15], br: ["Baton Rouge, LA", 30.41, -91.18], tus: ["Tuscaloosa, AL", 33.21, -87.57],
  aub: ["Auburn, AL", 32.61, -85.48], ath: ["Athens, GA", 33.96, -83.38], gnv: ["Gainesville, FL", 29.65, -82.32], lex: ["Lexington, KY", 38.04, -84.5],
  ox: ["Oxford, MS", 34.37, -89.52], sta: ["Starkville, MS", 33.45, -88.82], com: ["Columbia, SC", 34.0, -81.03], knx: ["Knoxville, TN", 35.96, -83.92],
  cs: ["College Station, TX", 30.63, -96.33], fay: ["Fayetteville, AR", 36.06, -94.16], mo: ["Columbia, MO", 38.95, -92.33], nor: ["Norman, OK", 35.22, -97.44],
  aa: ["Ann Arbor, MI", 42.28, -83.74], el: ["East Lansing, MI", 42.73, -84.48], sc: ["State College, PA", 40.79, -77.86], wl: ["West Lafayette, IN", 40.42, -86.91],
  blm: ["Bloomington, IN", 39.17, -86.53], ic: ["Iowa City, IA", 41.66, -91.53], mad: ["Madison, WI", 43.07, -89.4], lin: ["Lincoln, NE", 40.81, -96.7],
  eug: ["Eugene, OR", 44.05, -123.09], ev: ["Evanston, IL", 42.05, -87.69], cha: ["Champaign, IL", 40.12, -88.24], pis: ["Piscataway, NJ", 40.55, -74.46],
  cp: ["College Park, MD", 38.99, -76.94], dur: ["Durham, NC", 35.99, -78.9], ch: ["Chapel Hill, NC", 35.91, -79.05], cle2: ["Clemson, SC", 34.68, -82.84],
  tal: ["Tallahassee, FL", 30.44, -84.28], bks: ["Blacksburg, VA", 37.23, -80.41], cvl: ["Charlottesville, VA", 38.03, -78.48], lou: ["Louisville, KY", 38.25, -85.76],
  sb: ["South Bend, IN", 41.68, -86.25], syr: ["Syracuse, NY", 43.05, -76.15], stf: ["Stanford, CA", 37.43, -122.17], brk: ["Berkeley, CA", 37.87, -122.26],
  ftw: ["Fort Worth, TX", 32.73, -97.36], lub: ["Lubbock, TX", 33.58, -101.86], prv: ["Provo, UT", 40.23, -111.66], ams: ["Ames, IA", 42.03, -93.62],
  man: ["Manhattan, KS", 39.18, -96.57], law: ["Lawrence, KS", 38.97, -95.24], sw: ["Stillwater, OK", 36.12, -97.07], mgt: ["Morgantown, WV", 39.63, -79.96],
  tuc: ["Tucson, AZ", 32.22, -110.97], tem: ["Tempe, AZ", 33.42, -111.94], bou: ["Boulder, CO", 40.01, -105.27], sto: ["Storrs, CT", 41.81, -72.25],
  vil: ["Villanova, PA", 40.04, -75.35], gon: ["Spokane, WA", 47.66, -117.43], tx: ["Prairie View, TX", 30.09, -95.99], hu: ["Washington, DC", 38.92, -77.02],
  jsu: ["Jackson, MS", 32.3, -90.18], fam: ["Tallahassee, FL", 30.43, -84.29], smu: ["Dallas, TX", 32.84, -96.78],
};

/** League | team name | place key | brand color */
const RAW = `
NBA|Atlanta Hawks|atl|#E03A3E;NBA|Boston Celtics|bos|#007A33;NBA|Brooklyn Nets|bkn|#111111;NBA|Charlotte Hornets|clt|#1D1160;NBA|Chicago Bulls|chi|#CE1141;NBA|Cleveland Cavaliers|cle|#860038;NBA|Dallas Mavericks|dal|#00538C;NBA|Denver Nuggets|den|#0E2240;NBA|Detroit Pistons|det|#C8102E;NBA|Golden State Warriors|sf|#1D428A;NBA|Houston Rockets|hou|#CE1141;NBA|Indiana Pacers|ind|#002D62;NBA|LA Clippers|la|#C8102E;NBA|Los Angeles Lakers|la|#552583;NBA|Memphis Grizzlies|mem|#5D76A9;NBA|Miami Heat|mia|#98002E;NBA|Milwaukee Bucks|mil|#00471B;NBA|Minnesota Timberwolves|min|#0C2340;NBA|New Orleans Pelicans|no|#0C2340;NBA|New York Knicks|nyc|#F58426;NBA|Oklahoma City Thunder|okc|#007AC1;NBA|Orlando Magic|orl|#0077C0;NBA|Philadelphia 76ers|phi|#006BB6;NBA|Phoenix Suns|phx|#E56020;NBA|Portland Trail Blazers|por|#E03A3E;NBA|Sacramento Kings|sac|#5A2D81;NBA|San Antonio Spurs|sa|#8A8D8F;NBA|Toronto Raptors|tor|#CE1141;NBA|Utah Jazz|slc|#002B5C;NBA|Washington Wizards|dc|#002B5C;
NFL|Arizona Cardinals|ari|#97233F;NFL|Atlanta Falcons|atl|#A71930;NFL|Baltimore Ravens|bal|#241773;NFL|Buffalo Bills|buf|#00338D;NFL|Carolina Panthers|clt|#0085CA;NFL|Chicago Bears|chi|#0B162A;NFL|Cincinnati Bengals|cin|#FB4F14;NFL|Cleveland Browns|cle|#FF3C00;NFL|Dallas Cowboys|dal|#041E42;NFL|Denver Broncos|den|#FB4F14;NFL|Detroit Lions|det|#0076B6;NFL|Green Bay Packers|gb|#203731;NFL|Houston Texans|hou|#03202F;NFL|Indianapolis Colts|ind|#002C5F;NFL|Jacksonville Jaguars|jax|#006778;NFL|Kansas City Chiefs|kc|#E31837;NFL|Las Vegas Raiders|lv|#A5ACAF;NFL|Los Angeles Chargers|la|#0080C6;NFL|Los Angeles Rams|la|#003594;NFL|Miami Dolphins|mia|#008E97;NFL|Minnesota Vikings|min|#4F2683;NFL|New England Patriots|ne|#002244;NFL|New Orleans Saints|no|#D3BC8D;NFL|New York Giants|nyc|#0B2265;NFL|New York Jets|nyc|#125740;NFL|Philadelphia Eagles|phi|#004C54;NFL|Pittsburgh Steelers|pit|#FFB612;NFL|San Francisco 49ers|sf|#AA0000;NFL|Seattle Seahawks|sea|#002244;NFL|Tampa Bay Buccaneers|tb|#D50A0A;NFL|Tennessee Titans|nsh|#4B92DB;NFL|Washington Commanders|dc|#5A1414;
MLB|Arizona Diamondbacks|ari|#A71930;MLB|Atlanta Braves|atl|#CE1141;MLB|Baltimore Orioles|bal|#DF4601;MLB|Boston Red Sox|bos|#BD3039;MLB|Chicago Cubs|chi|#0E3386;MLB|Chicago White Sox|chi|#27251F;MLB|Cincinnati Reds|cin|#C6011F;MLB|Cleveland Guardians|cle|#00385D;MLB|Colorado Rockies|den|#33006F;MLB|Detroit Tigers|det|#0C2340;MLB|Houston Astros|hou|#EB6E1F;MLB|Kansas City Royals|kc|#004687;MLB|Los Angeles Angels|la|#BA0021;MLB|Los Angeles Dodgers|la|#005A9C;MLB|Miami Marlins|mia|#00A3E0;MLB|Milwaukee Brewers|mil|#12284B;MLB|Minnesota Twins|min|#002B5C;MLB|New York Mets|nyc|#FF5910;MLB|New York Yankees|nyc|#0C2340;MLB|Athletics|sac|#003831;MLB|Philadelphia Phillies|phi|#E81828;MLB|Pittsburgh Pirates|pit|#FDB827;MLB|San Diego Padres|sd|#2F241D;MLB|San Francisco Giants|sf|#FD5A1E;MLB|Seattle Mariners|sea|#0C2C56;MLB|St. Louis Cardinals|stl|#C41E3A;MLB|Tampa Bay Rays|tb|#092C5C;MLB|Texas Rangers|dal|#003278;MLB|Toronto Blue Jays|tor|#134A8E;MLB|Washington Nationals|dc|#AB0003;
NHL|Anaheim Ducks|la|#F47A38;NHL|Boston Bruins|bos|#FFB81C;NHL|Buffalo Sabres|buf|#003087;NHL|Calgary Flames|cgy|#C8102E;NHL|Carolina Hurricanes|ral|#CC0000;NHL|Chicago Blackhawks|chi|#CF0A2C;NHL|Colorado Avalanche|den|#6F263D;NHL|Columbus Blue Jackets|col|#002654;NHL|Dallas Stars|dal|#006847;NHL|Detroit Red Wings|det|#CE1126;NHL|Edmonton Oilers|edm|#041E42;NHL|Florida Panthers|mia|#C8102E;NHL|Los Angeles Kings|la|#111111;NHL|Minnesota Wild|min|#154734;NHL|Montréal Canadiens|mtl|#AF1E2D;NHL|Nashville Predators|nsh|#FFB81C;NHL|New Jersey Devils|nyc|#CE1126;NHL|New York Islanders|nyc|#00539B;NHL|New York Rangers|nyc|#0038A8;NHL|Ottawa Senators|ott|#C52032;NHL|Philadelphia Flyers|phi|#F74902;NHL|Pittsburgh Penguins|pit|#FCB514;NHL|San Jose Sharks|sf|#006D75;NHL|Seattle Kraken|sea|#001628;NHL|St. Louis Blues|stl|#002F87;NHL|Tampa Bay Lightning|tb|#002868;NHL|Toronto Maple Leafs|tor|#00205B;NHL|Utah Mammoth|slc|#71AFE5;NHL|Vancouver Canucks|van|#00205B;NHL|Vegas Golden Knights|lv|#B4975A;NHL|Washington Capitals|dc|#C8102E;NHL|Winnipeg Jets|wpg|#041E42;
WNBA|Atlanta Dream|atl|#C8102E;WNBA|Chicago Sky|chi|#418FDE;WNBA|Connecticut Sun|sto|#F05023;WNBA|Dallas Wings|dal|#0C2340;WNBA|Golden State Valkyries|sf|#6F3B8F;WNBA|Indiana Fever|ind|#E03A3E;WNBA|Las Vegas Aces|lv|#A7A8AA;WNBA|Los Angeles Sparks|la|#552583;WNBA|Minnesota Lynx|min|#236192;WNBA|New York Liberty|bkn|#6ECEB2;WNBA|Phoenix Mercury|phx|#CB6015;WNBA|Seattle Storm|sea|#2C5235;WNBA|Washington Mystics|dc|#C8102E;
MLS|Atlanta United|atl|#80000A;MLS|Austin FC|aus|#00B140;MLS|Charlotte FC|clt|#1A85C8;MLS|Chicago Fire|chi|#7CCDEF;MLS|FC Cincinnati|cin|#F05323;MLS|Colorado Rapids|den|#960A2C;MLS|Columbus Crew|col|#FEDD00;MLS|FC Dallas|dal|#E81F3E;MLS|D.C. United|dc|#111111;MLS|Houston Dynamo|hou|#FF6B00;MLS|Inter Miami|mia|#F7B5CD;MLS|LA Galaxy|la|#00245D;MLS|LAFC|la|#C39E6D;MLS|Minnesota United|min|#8CD2F4;MLS|CF Montréal|mtl|#0033A1;MLS|Nashville SC|nsh|#ECE83A;MLS|New England Revolution|ne|#0A2240;MLS|New York City FC|nyc|#6CACE4;MLS|New York Red Bulls|nyc|#ED1E36;MLS|Orlando City|orl|#633492;MLS|Philadelphia Union|phi|#071B2C;MLS|Portland Timbers|por|#004812;MLS|Real Salt Lake|slc|#B30838;MLS|San Diego FC|sd|#00BFB3;MLS|San Jose Earthquakes|sf|#0067B1;MLS|Seattle Sounders|sea|#5D9741;MLS|Sporting KC|kc|#93B1D7;MLS|St. Louis City SC|stl|#EC1458;MLS|Toronto FC|tor|#B81137;MLS|Vancouver Whitecaps|van|#00245E;
College|LSU Tigers|br|#461D7C;College|Texas Longhorns|aus|#BF5700;College|Alabama Crimson Tide|tus|#9E1B32;College|Auburn Tigers|aub|#0C2340;College|Georgia Bulldogs|ath|#BA0C2F;College|Florida Gators|gnv|#0021A5;College|Kentucky Wildcats|lex|#0033A0;College|Ole Miss Rebels|ox|#CE1126;College|Mississippi State Bulldogs|sta|#660000;College|South Carolina Gamecocks|com|#73000A;College|Tennessee Volunteers|knx|#FF8200;College|Texas A&M Aggies|cs|#500000;College|Arkansas Razorbacks|fay|#9D2235;College|Missouri Tigers|mo|#F1B82D;College|Oklahoma Sooners|nor|#841617;College|Vanderbilt Commodores|nsh|#866D4B;College|Michigan Wolverines|aa|#00274C;College|Ohio State Buckeyes|col|#BB0000;College|Michigan State Spartans|el|#18453B;College|Penn State Nittany Lions|sc|#041E42;College|Purdue Boilermakers|wl|#CEB888;College|Indiana Hoosiers|blm|#990000;College|Iowa Hawkeyes|ic|#FFCD00;College|Wisconsin Badgers|mad|#C5050C;College|Nebraska Cornhuskers|lin|#E41C38;College|Oregon Ducks|eug|#154733;College|USC Trojans|la|#990000;College|UCLA Bruins|la|#2D68C4;College|Washington Huskies|sea|#4B2E83;College|Northwestern Wildcats|ev|#4E2A84;College|Illinois Fighting Illini|cha|#E84A27;College|Minnesota Golden Gophers|min|#7A0019;College|Maryland Terrapins|cp|#E03A3E;College|Rutgers Scarlet Knights|pis|#CC0033;College|Duke Blue Devils|dur|#003087;College|North Carolina Tar Heels|ch|#7BAFD4;College|NC State Wolfpack|ral|#CC0000;College|Clemson Tigers|cle2|#F56600;College|Florida State Seminoles|tal|#782F40;College|Miami Hurricanes|mia|#F47321;College|Virginia Tech Hokies|bks|#630031;College|Virginia Cavaliers|cvl|#232D4B;College|Louisville Cardinals|lou|#AD0000;College|Notre Dame Fighting Irish|sb|#0C2340;College|Syracuse Orange|syr|#F76900;College|Stanford Cardinal|stf|#8C1515;College|Cal Golden Bears|brk|#003262;College|SMU Mustangs|smu|#C8102E;College|TCU Horned Frogs|ftw|#4D1979;College|Texas Tech Red Raiders|lub|#CC0000;College|Houston Cougars|hou|#C8102E;College|BYU Cougars|prv|#002E5D;College|Iowa State Cyclones|ams|#C8102E;College|Kansas Jayhawks|law|#0051BA;College|Kansas State Wildcats|man|#512888;College|Oklahoma State Cowboys|sw|#FF7300;College|West Virginia Mountaineers|mgt|#002855;College|Arizona Wildcats|tuc|#CC0033;College|Arizona State Sun Devils|tem|#8C1D40;College|Colorado Buffaloes|bou|#CFB87C;College|Utah Utes|slc|#CC0000;College|UConn Huskies|sto|#000E2F;College|Villanova Wildcats|vil|#00205B;College|Gonzaga Bulldogs|gon|#041E42;College|Howard Bison|hu|#003A63;College|Jackson State Tigers|jsu|#002147;College|FAMU Rattlers|fam|#F47937;College|Prairie View A&M Panthers|tx|#4F2D7F
`;

function slugify(s: string) { return s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""); }
function hash(s: string) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return Math.abs(h); }
function abbrFor(name: string) {
  const words = name.replace(/[^A-Za-z0-9& ]/g, "").split(" ").filter(Boolean);
  return (words.length === 1 ? words[0].slice(0, 3) : words.slice(0, 3).map(w => w[0]).join("")).toUpperCase();
}

/** ESPN CDN logo URLs keyed by league + order / college name. Falls back to a monogram if a URL fails. */
const PRO_LOGOS: Partial<Record<GroupLeague, string[]>> = {
  NBA: ["atl", "bos", "bkn", "cha", "chi", "cle", "dal", "den", "det", "gs", "hou", "ind", "lac", "lal", "mem", "mia", "mil", "min", "no", "ny", "okc", "orl", "phi", "phx", "por", "sac", "sa", "tor", "utah", "wsh"],
  NFL: ["ari", "atl", "bal", "buf", "car", "chi", "cin", "cle", "dal", "den", "det", "gb", "hou", "ind", "jax", "kc", "lv", "lac", "lar", "mia", "min", "ne", "no", "nyg", "nyj", "phi", "pit", "sf", "sea", "tb", "ten", "wsh"],
  MLB: ["ari", "atl", "bal", "bos", "chc", "chw", "cin", "cle", "col", "det", "hou", "kc", "laa", "lad", "mia", "mil", "min", "nym", "nyy", "ath", "phi", "pit", "sd", "sf", "sea", "stl", "tb", "tex", "tor", "wsh"],
  NHL: ["ana", "bos", "buf", "cgy", "car", "chi", "col", "cbj", "dal", "det", "edm", "fla", "la", "min", "mtl", "nsh", "nj", "nyi", "nyr", "ott", "phi", "pit", "sj", "sea", "stl", "tb", "tor", "utah", "van", "vgk", "wsh", "wpg"],
  WNBA: ["atl", "chi", "conn", "dal", "gs", "ind", "lv", "la", "min", "ny", "phx", "sea", "wsh"],
};
const COLLEGE_LOGOS: [string, number][] = [["LSU", 99], ["Texas Longhorns", 251], ["Alabama", 333], ["Auburn", 2], ["Georgia Bulldogs", 61], ["Florida Gators", 57], ["Kentucky", 96], ["Ole Miss", 145], ["Mississippi State", 344], ["South Carolina", 2579], ["Tennessee", 2633], ["Texas A&M", 245], ["Arkansas", 8], ["Missouri", 142], ["Oklahoma Sooners", 201], ["Vanderbilt", 238], ["Michigan Wolverines", 130], ["Ohio State", 194], ["Michigan State", 127], ["Penn State", 213], ["Purdue", 2509], ["Indiana Hoosiers", 84], ["Iowa Hawkeyes", 2294], ["Wisconsin", 275], ["Nebraska", 158], ["Oregon Ducks", 2483], ["USC", 30], ["UCLA", 26], ["Washington Huskies", 264], ["Northwestern", 77], ["Illinois", 356], ["Minnesota Golden", 135], ["Maryland", 120], ["Rutgers", 164], ["Duke", 150], ["North Carolina", 153], ["NC State", 152], ["Clemson", 228], ["Florida State", 52], ["Miami Hurricanes", 2390], ["Virginia Tech", 259], ["Virginia Cavaliers", 258], ["Louisville", 97], ["Notre Dame", 87], ["Syracuse", 183], ["Stanford", 24], ["Cal Golden", 25], ["SMU", 2567], ["TCU", 2628], ["Texas Tech", 2641], ["Houston Cougars", 248], ["BYU", 252], ["Iowa State", 66], ["Kansas Jayhawks", 2305], ["Kansas State", 2306], ["Oklahoma State", 197], ["West Virginia", 277], ["Arizona Wildcats", 12], ["Arizona State", 9], ["Colorado", 38], ["Utah Utes", 254], ["UConn", 41], ["Villanova", 222], ["Gonzaga", 2250], ["Howard", 47], ["Jackson State", 2755], ["FAMU", 50], ["Prairie View", 2504]];
export function teamLogo(league: GroupLeague, name: string, index: number): string | undefined {
  if (league === "College") { const hit = COLLEGE_LOGOS.find(([k]) => name.startsWith(k)); return hit ? `https://a.espncdn.com/i/teamlogos/ncaa/500/${hit[1]}.png` : undefined; }
  const code = PRO_LOGOS[league]?.[index];
  return code ? `https://a.espncdn.com/i/teamlogos/${league.toLowerCase()}/500/${code}.png` : undefined;
}

const BASE: Record<GroupLeague, number> = { College: 9000, NBA: 22000, NFL: 30000, MLB: 14000, NHL: 9000, WNBA: 8000, MLS: 7000, Community: 0 };

const leagueIndex: Partial<Record<GroupLeague, number>> = {};
export const TEAM_GROUPS: TeamGroup[] = RAW.split(";").map(r => r.trim()).filter(Boolean).map(r => {
  const [league, name, key, color] = r.split("|") as [GroupLeague, string, string, string];
  const idx = leagueIndex[league] ?? 0; leagueIndex[league] = idx + 1;
  const [place, lat, lng] = PLACES[key];
  const h = hash(name);
  return {
    id: `team-${slugify(name)}`, name, league, color, place, lat, lng, abbr: abbrFor(name), logo: teamLogo(league, name, idx),
    members: BASE[league] + (h % 26000), image: "",
    blurb: `${name} fans in ${place} and everywhere — game days, watch parties, hot takes and local meetups.`,
  };
});

export const GROUP_LEAGUES: GroupLeague[] = ["College", "NBA", "NFL", "MLB", "NHL", "WNBA", "MLS", "Community"];

export function searchGroups<T extends { name: string }>(groups: T[], query: string): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return groups;
  const terms = q.split(/\s+/);
  return groups.filter(g => {
    const hay = `${g.name} ${(g as Partial<TeamGroup>).place ?? ""} ${(g as Partial<TeamGroup>).league ?? ""} ${(g as Partial<TeamGroup>).abbr ?? ""}`.toLowerCase();
    return terms.every(t => hay.includes(t));
  });
}

/** Popular near a point: within ~700km, ranked by members weighted by closeness. */
export function popularNear(point: { lat: number; lng: number }, limit = 10): (TeamGroup & { km: number })[] {
  return TEAM_GROUPS.map(g => ({ ...g, km: distanceKm(point, g) }))
    .filter(g => g.km < 700)
    .sort((a, b) => b.members / (1 + b.km / 60) - a.members / (1 + a.km / 60))
    .slice(0, limit);
}

export type CommunityAthlete = {
  id: string; name: string; sport: string; team: string; place: string; lat: number; lng: number;
  followers: number; following: number; posts: number; image?: string; cover: string; bio: string;
  highlights: string[]; teamGroupId?: string; handle: string;
};

export const COMMUNITY_ATHLETES: CommunityAthlete[] = [
  { id: "damian-lillard", name: "Damian Lillard", handle: "@damianlillard", sport: "Basketball", team: "Portland Trail Blazers", place: "Portland, OR", lat: 45.52, lng: -122.68, followers: 9_800_000, following: 812, posts: 2140, image: M.dameStudio, cover: M.dameRed, bio: "Nine-time All-Star, Dame Time, Dame D.O.L.L.A. Back in Rip City and hosting community nights for fans.", highlights: ["9× NBA All-Star", "NBA 75th Anniversary Team", "Olympic gold medalist"], teamGroupId: "team-portland-trail-blazers" },
  { id: "sloane-stephens", name: "Sloane Stephens", handle: "@sloanestephens", sport: "Tennis", team: "WTA Tour", place: "Fort Lauderdale, FL", lat: 26.12, lng: -80.14, followers: 1_400_000, following: 640, posts: 1520, image: M.sloaneNike, cover: M.sloaneField, bio: "US Open champion and founder of the Sloane Stephens Foundation, growing tennis in underserved communities.", highlights: ["2017 US Open champion", "Former world No. 3", "Foundation founder"] },
  { id: "kyrie-irving", name: "Kyrie Irving", handle: "@kyrieirving", sport: "Basketball", team: "Dallas Mavericks", place: "Dallas, TX", lat: 32.78, lng: -96.8, followers: 18_900_000, following: 320, posts: 980, image: M.kyrieHoodie, cover: M.kyrieCourt, bio: "NBA champion and handle wizard. World tour stops, youth camps and community courts.", highlights: ["2016 NBA champion", "8× NBA All-Star", "Olympic gold medalist"], teamGroupId: "team-dallas-mavericks" },
  { id: "chris-paul", name: "Chris Paul", handle: "@cp3", sport: "Basketball", team: "LA Clippers", place: "Los Angeles, CA", lat: 34.05, lng: -118.24, followers: 12_100_000, following: 1020, posts: 3300, image: M.chrisPaulOkc, cover: M.chrisPaulOkc, bio: "The Point God. Twelve-time All-Star, HBCU advocate and CP3 Foundation founder.", highlights: ["12× NBA All-Star", "Two-time Olympic gold", "HBCU champion"], teamGroupId: "team-la-clippers" },
  { id: "dwyane-wade", name: "Dwyane Wade", handle: "@dwyanewade", sport: "Basketball", team: "Miami Heat legend", place: "Miami, FL", lat: 25.76, lng: -80.19, followers: 19_600_000, following: 1540, posts: 4100, image: M.wadeGreen, cover: M.wadeSuit, bio: "Three-time NBA champion and Hall of Famer. Fashion, wine, ownership and Miami culture.", highlights: ["3× NBA champion", "Hall of Fame 2023", "2006 Finals MVP"], teamGroupId: "team-miami-heat" },
  { id: "myron-rolle", name: "Dr. Myron Rolle", handle: "@myronrolle", sport: "Football & Neurosurgery", team: "Florida State Seminoles legend", place: "Tallahassee, FL", lat: 30.44, lng: -84.28, followers: 890_000, following: 410, posts: 720, image: M.myronScrubs, cover: M.myronFsu, bio: "Former NFL safety turned neurosurgeon and Rhodes Scholar. Founder of the Myron L. Rolle Foundation, bridging sport and medicine.", highlights: ["Rhodes Scholar", "Neurosurgeon (MGH/Harvard)", "Former NFL safety"], teamGroupId: "team-florida-state-seminoles" },
  { id: "giannis", name: "Giannis Antetokounmpo", handle: "@giannis_an34", sport: "Basketball", team: "Milwaukee Bucks", place: "Milwaukee, WI", lat: 43.04, lng: -87.91, followers: 15_200_000, following: 410, posts: 1250, image: M.giannisSigning, cover: M.giannisFans, bio: "Two-time MVP and NBA champion. Signing days and fan meetups across the Deer District.", highlights: ["2× NBA MVP", "2021 NBA champion", "Finals MVP"], teamGroupId: "team-milwaukee-bucks" },
  { id: "patrick-mahomes", name: "Patrick Mahomes", handle: "@patrickmahomes", sport: "Football", team: "Kansas City Chiefs", place: "Kansas City, MO", lat: 39.1, lng: -94.58, followers: 7_400_000, following: 560, posts: 870, cover: M.arena, bio: "Three-time Super Bowl champion quarterback and Texas Tech legend.", highlights: ["3× Super Bowl champion", "2× NFL MVP", "3× Super Bowl MVP"], teamGroupId: "team-kansas-city-chiefs" },
  { id: "travis-kelce", name: "Travis Kelce", handle: "@tkelce", sport: "Football", team: "Kansas City Chiefs", place: "Kansas City, MO", lat: 39.1, lng: -94.58, followers: 11_500_000, following: 640, posts: 1450, image: M.kelcePortrait, cover: M.kelceEntrance, bio: "Chiefs tight end and one of the greatest ever at the position. Hosts watch parties, tailgates and youth tight-end clinics in Kansas City.", highlights: ["4× Super Bowl champion", "11× Pro Bowl", "Tight-end receiving records"], teamGroupId: "team-kansas-city-chiefs" },
  { id: "simone-biles", name: "Simone Biles", handle: "@simonebiles", sport: "Gymnastics", team: "Team USA", place: "Houston, TX", lat: 29.76, lng: -95.37, followers: 12_600_000, following: 900, posts: 2300, cover: M.sloaneCourt, bio: "The most decorated gymnast in history, training and inspiring from Houston.", highlights: ["11 Olympic medals", "30 World medals", "GOAT"] },
  { id: "jayden-daniels", name: "Jayden Daniels", handle: "@jayden.daniels", sport: "Football", team: "Washington Commanders", place: "Washington, DC", lat: 38.9, lng: -77.04, followers: 1_200_000, following: 480, posts: 310, cover: M.arena, bio: "Heisman winner from LSU and NFL Offensive Rookie of the Year.", highlights: ["2023 Heisman Trophy", "Offensive Rookie of the Year", "LSU legend"], teamGroupId: "team-washington-commanders" },
  { id: "angel-reese", name: "Angel Reese", handle: "@angelreese5", sport: "Basketball", team: "Chicago Sky", place: "Chicago, IL", lat: 41.88, lng: -87.63, followers: 4_700_000, following: 1100, posts: 1800, cover: M.fans, bio: "LSU national champion turned WNBA All-Star, podcaster and style icon.", highlights: ["NCAA champion (LSU)", "WNBA All-Star", "Rebounding records"], teamGroupId: "team-chicago-sky" },
  { id: "shohei-ohtani", name: "Shohei Ohtani", handle: "@shoheiohtani", sport: "Baseball", team: "Los Angeles Dodgers", place: "Los Angeles, CA", lat: 34.05, lng: -118.24, followers: 8_100_000, following: 12, posts: 210, cover: M.arena, bio: "Two-way superstar and multi-time MVP.", highlights: ["4× MVP", "World Series champion", "50/50 season"], teamGroupId: "team-los-angeles-dodgers" },
];

export function athleteById(id: string | null) { return COMMUNITY_ATHLETES.find(a => a.id === id); }

export function athletesNear(point: { lat: number; lng: number }, limit = 8) {
  return COMMUNITY_ATHLETES.map(a => ({ ...a, km: distanceKm(point, a) })).sort((a, b) => a.km - b.km).slice(0, limit);
}

export function initials(name: string) { return name.split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase(); }
