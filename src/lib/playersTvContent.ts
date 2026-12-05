import asset0 from "../assets/playerstv/playerstv-logo.png.asset.json";
import asset1 from "../assets/playerstv/athlete-network.jpg.asset.json";
import asset2 from "../assets/playerstv/family-business.jpg.asset.json";
import asset3 from "../assets/playerstv/health-is-wealth.jpg.asset.json";
import asset4 from "../assets/playerstv/easy-buckets.jpg.asset.json";
import asset5 from "../assets/playerstv/breathe-through-it.jpg.asset.json";
import asset6 from "../assets/playerstv/aerial-view-with-aerial-powers.png.asset.json";
import asset7 from "../assets/playerstv/the-lowe-point-with-chaunt-lowe.jpg.asset.json";
import asset8 from "../assets/playerstv/health-is-wealth-poster.png.asset.json";
import asset9 from "../assets/playerstv/easy-buckets-poster.png.asset.json";
import asset10 from "../assets/playerstv/no-media-poster.png.asset.json";
import asset11 from "../assets/playerstv/ptv-plus-logo.png.asset.json";
import asset12 from "../assets/playerstv/news-wade.webp.asset.json";
import asset13 from "../assets/playerstv/news-montgomery.avif.asset.json";
import asset14 from "../assets/playerstv/news-trout.jpg.asset.json";
import familyPoster from "../assets/playerstv/family-business-poster.png.asset.json";
import breathePoster from "../assets/playerstv/breathe-through-it-poster.png.asset.json";
import aerialPoster from "../assets/playerstv/aerial-view-poster.jpg.asset.json";
import redCover from "../assets/playerstv/landing-red.jpg";
import athletesHero from "../assets/playerstv/landing-athletes.jpg.asset.json";
import athletesJoined from "../assets/playerstv/joined-athletes.jpg.asset.json";
import lowePoster from "../assets/playerstv/lowe-point-poster.jpg.asset.json";
import pChef from "../assets/playerstv/show-cb_poster_1400x2000.png.asset.json";
import pDrive from "../assets/playerstv/show-dd_poster_1400x2000.png.asset.json";
import pFamilyFirst from "../assets/playerstv/show-family_first.jpg.asset.json";
import pFront from "../assets/playerstv/show-front_office_7x10_poster.png.asset.json";
import pHbcu from "../assets/playerstv/show-hbcu_hometown_heroes_7x10.jpg.asset.json";
import pLevel from "../assets/playerstv/show-level_up_7x10_show_poster.jpg.asset.json";
import pLong from "../assets/playerstv/show-longgame7x10.png.asset.json";
import pPhoto from "../assets/playerstv/show-photographicmemories7x10.png.asset.json";
import pSneaker from "../assets/playerstv/show-sneaker.jpg.asset.json";
import pChiney from "../assets/playerstv/show-tcs_poster_1400x2000.png.asset.json";
import pVino from "../assets/playerstv/show-vt_poster_1400x2000.png.asset.json";

const PLUS = "https://playerstv.com/ptvplus";

export const PLAYERSTV_MEDIA = { logo: asset0.url, hero: asset10.url, about: asset1.url, broadcast: asset1.url, showBanner: asset2.url, landing: athletesHero.url, joined: athletesJoined.url, redCover };

/** Official-source snapshot; links open the original publisher. Media reuse rights must be confirmed before publishing. */
export const PLAYERSTV_CONTENT = {
  "description": "Athlete-owned media network and content provider focused on sports lifestyle, culture and entertainment.",
  "about": "Provide sports fans access to professional athletes’ lives inside and outside their sport. PlayersTV brings together athlete-led comedy, reality shows, documentaries, podcasts and movies.",
  "aboutUrl": "https://playerstv.com/who-we-are/",
  "watchUrl": "https://playerstv.com/watch/",
  "watchDescription": "Watch the live network on PlayersTV, or explore the PlayersTV+ streaming destination for original programming. Availability is determined by the viewing service.",
  "shows": [
    {
      "id": "family-business",
      "title": "Family Business",
      "description": "Jerome “Junkyard Dog” Williams · Family travel, service, community and legacy.",
      "category": "LIFESTYLE",
      "url": "https://playerstv.com/jerome-junkyard-dog-williams-debuts-new-show-family-business-on-playerstv/",
      "image": familyPoster.url
    },
    {
      "id": "health-is-wealth",
      "title": "Health Is Wealth",
      "description": "Dr. Myron Rolle · Athlete interviews about wellness, longevity, mental health and purpose; launch guest Sheryl Swoopes.",
      "category": "WELLNESS",
      "url": "https://playerstv.com/health-is-wealth-a-groundbreaking-new-series-with-dr-myron-rolle/",
      "image": asset8.url
    },
    {
      "id": "easy-buckets",
      "title": "Easy Buckets",
      "description": "Erica Wheeler and JT · Unfiltered basketball conversations; episode 4 features Tiffany Mitchell.",
      "category": "CONVERSATIONS",
      "url": "https://playerstv.com/easy-buckets-episode-4/",
      "image": asset9.url
    },
    {
      "id": "breathe-through-it",
      "title": "Breathe Through It",
      "description": "Monique Billings; co-host Aloni Ford · Yoga flow-led interviews about mindfulness and balance.",
      "category": "WELLNESS",
      "url": "https://playerstv.com/playerstv-announces-breathe-through-it-with-monique-billings-a-first-of-its-kind-original-show-merging-yoga-mindfulness-and-sport/",
      "image": breathePoster.url
    },
    {
      "id": "aerial-view-with-aerial-powers",
      "title": "Aerial View with Aerial Powers",
      "description": "Aerial Powers · Original talk show hosted by the WNBA champion and gaming personality.",
      "category": "CONVERSATIONS",
      "url": "https://playerstv.com/playerstv-announces-aerial-view-with-aerial-powers-a-new-original-show-starring-the-wnba-champion-and-gaming-trailblazer/",
      "image": aerialPoster.url
    },
    {
      "id": "the-lowe-point-with-chaunt-lowe",
      "title": "The Lowe Point with Chaunté Lowe",
      "description": "Chaunté Lowe · Original show hosted by the Olympic medalist and breast cancer survivor.",
      "category": "CONVERSATIONS",
      "url": "https://playerstv.com/playerstv-launches-the-lowe-point-with-chaunte-lowe-a-new-original-show-starring-the-olympic-medalist-breast-cancer-survivor-and-motivational-speaker/",
      "image": lowePoster.url
    },
    { "id": "front-office", "title": "Front Office", "description": "Travis Kelce · Athletes talk business, ownership and life beyond the field.", "category": "SPORTS & BUSINESS", "url": PLUS, "image": pFront.url },
    { "id": "hbcu-hometown-heroes", "title": "HBCU Hometown Heroes", "description": "Chris Paul · Celebrating HBCU communities and their hometown heroes.", "category": "DOCUMENTARY", "url": PLUS, "image": pHbcu.url },
    { "id": "the-chiney-show", "title": "The Chiney Show", "description": "Chiney Ogwumike · Conversations on sports, culture and lifestyle.", "category": "CONVERSATIONS", "url": PLUS, "image": pChiney.url },
    { "id": "vino-talk", "title": "Vino Talk", "description": "DeAndre Jordan · Wine, stories and candid conversations with guests.", "category": "LIFESTYLE", "url": PLUS, "image": pVino.url },
    { "id": "chef-ballers", "title": "Chef Ballers", "description": "Athletes step into the kitchen for a cooking competition.", "category": "LIFESTYLE", "url": PLUS, "image": pChef.url },
    { "id": "drive-dreams", "title": "Drive Dreams", "description": "Presented by Ford · Athletes share the journeys that drive them.", "category": "SPORTS & LIFESTYLE", "url": PLUS, "image": pDrive.url },
    { "id": "level-up", "title": "Level Up", "description": "Various talent · Stories of growth on and off the court.", "category": "SPORTS & LIFESTYLE", "url": PLUS, "image": pLevel.url },
    { "id": "long-game", "title": "Long Game", "description": "Athletes on longevity, legacy and building what lasts.", "category": "SPORTS & BUSINESS", "url": PLUS, "image": pLong.url },
    { "id": "photographic-memories", "title": "Photographic Memories", "description": "Garrett Temple · The stories behind career-defining photos.", "category": "INTERVIEWS", "url": PLUS, "image": pPhoto.url },
    { "id": "family-first", "title": "Family First", "description": "Chris Gaston · Sports, business and family.", "category": "SPORTS & BUSINESS", "url": "https://playerstv.com/playerstv-nba-agent-chris-gaston-family-first/", "image": pFamilyFirst.url },
    { "id": "sneaker-lounge", "title": "Sneaker Lounge", "description": "PJ Tucker · Sneakers and culture.", "category": "SNEAKERS & CULTURE", "url": "https://playerstv.com/playerstv-in-partnership-with-pj-tucker-launches-sneaker-lounge/", "image": pSneaker.url }
  ],
  "news": [
    {
      "id": "news-wade",
      "title": "Dwyane Wade Is Now a Fashion Executive. That Should Surprise Nobody",
      "url": "https://playerstv.com/dwyane-wade-is-now-a-fashion-executive-that-should-surprise-nobody/",
      "date": "2026-10-21",
      "category": "PLAYERS TV NEWS",
      "image": asset12.url
    },
    {
      "id": "news-montgomery",
      "title": "Renee Montgomery Is Covering the WNBA Finals. She Also Owns One of the Teams in It",
      "url": "https://playerstv.com/renee-montgomery-is-covering-the-wnba-finals-she-also-owns-one-of-the-teams-in-it/",
      "date": "2026-10-19",
      "category": "PLAYERS TV NEWS",
      "image": asset13.url
    },
    {
      "id": "news-trout",
      "title": "Mike Trout Didn’t Step Away From Baseball to Rest. He Built a Company",
      "url": "https://playerstv.com/mike-trout-didnt-step-away-from-baseball-to-rest-he-built-a-company/",
      "date": "2026-10-14",
      "category": "PLAYERS TV NEWS",
      "image": asset14.url
    }
  ],
  "socials": [
    {
      "id": "instagram",
      "title": "Instagram",
      "handle": "@playerstv",
      "url": "https://www.instagram.com/playerstv/"
    },
    {
      "id": "youtube",
      "title": "YouTube",
      "handle": "@PlayersTV_",
      "url": "https://www.youtube.com/@PlayersTV_"
    },
    {
      "id": "x",
      "title": "X",
      "handle": "@ThePlayersTV",
      "url": "https://twitter.com/ThePlayersTV"
    },
    {
      "id": "tiktok",
      "title": "TikTok",
      "handle": "@theplayerstv",
      "url": "https://tiktok.com/@theplayerstv"
    },
    {
      "id": "facebook",
      "title": "Facebook",
      "handle": "Players TV",
      "url": "https://www.facebook.com/p/Players-TV-100067362936553/"
    }
  ],
  "platforms": [
    {
      "name": "PlayersTV Live",
      "url": "https://playerstv.com/watch/"
    },
    {
      "name": "PlayersTV+",
      "url": "https://plus.playerstv.com/"
    },
    {
      "name": "YouTube",
      "url": "https://www.youtube.com/@PlayersTV_"
    }
  ],
  "researchedAt": "2026-10-23T15:25:53.697559+00:00",
  "sources": [
    "https://playerstv.com/",
    "https://playerstv.com/who-we-are/",
    "https://playerstv.com/watch/",
    "https://playerstv.com/newsroom/",
    "https://playerstv.com/ptvplus",
    "https://playerstv.com/playerstv-announces-breathe-through-it-with-monique-billings-a-first-of-its-kind-original-show-merging-yoga-mindfulness-and-sport/",
    "https://playerstv.com/playerstv-announces-aerial-view-with-aerial-powers-a-new-original-show-starring-the-wnba-champion-and-gaming-trailblazer/",
    "https://playerstv.com/playerstv-launches-the-lowe-point-with-chaunte-lowe-a-new-original-show-starring-the-olympic-medalist-breast-cancer-survivor-and-motivational-speaker/",
    "https://playerstv.com/playerstvs-fan-raise-unites-superstar-athletes-and-their-fans-to-scale-media-company-breaking-traditional-venture-funding-model/",
    "https://playerstv.com/dwyane-wade-is-now-a-fashion-executive-that-should-surprise-nobody/",
    "https://playerstv.com/mike-trout-didnt-step-away-from-baseball-to-rest-he-built-a-company/",
    "https://playerstv.com/devices/",
    "https://playerstv.com/renee-montgomery-is-covering-the-wnba-finals-she-also-owns-one-of-the-teams-in-it/",
    "https://playerstv.com/easy-buckets-episode-4/",
    "https://playerstv.com/jerome-junkyard-dog-williams-debuts-new-show-family-business-on-playerstv/",
    "https://playerstv.com/health-is-wealth-a-groundbreaking-new-series-with-dr-myron-rolle/"
  ]
};
