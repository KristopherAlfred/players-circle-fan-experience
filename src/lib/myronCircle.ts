import portrait from "@/assets/myron/portrait.webp.asset.json";
import athlete from "@/assets/myron/athlete.webp.asset.json";
import medicine from "@/assets/myron/medicine.webp.asset.json";
import clinical from "@/assets/myron/clinical.webp.asset.json";
import scholar from "@/assets/myron/scholar.webp.asset.json";
import mission from "@/assets/myron/mission.webp.asset.json";
import education from "@/assets/myron/education.webp.asset.json";
import nfl from "@/assets/myron/nfl.webp.asset.json";
import background from "@/assets/myron-editorial-background.jpg";
export const MYRON_BACKGROUND = background;
export const MYRON_TEMPLATE_ID = "dr-myron-rolle";
export const MYRON_INTERESTS = [
  "Health & Wellness",
  "Mental Health",
  "Performance & Discipline",
  "Neurosurgery & Medicine",
  "Leadership & Career",
  "Education & Learning",
  "Faith & Purpose",
  "Football & Sports",
  "Behind the Scenes",
  "Humanitarian Work",
  "Health Is Wealth",
  "Live Events & Q&As",
  "The 2% Way",
  "Family & Personal Life",
  "Community & Giving Back",
  "Nutrition & Longevity",
  "Books & Writing",
  "Motivation & Mindset",
];
export const MYRON_CHAPTERS = [
  {
    id: "athlete",
    title: "The Athlete",
    body: "Discipline. Teamwork. A bigger purpose.",
    detail:
      "At Florida State, Myron Rolle pursued excellence on the football field and in the classroom.",
    source:
      "https://med.fsu.edu/spotlight/home/rolle-tackles-next-chapter-attending-pediatric-neurosurgeon/fri-09192025-1135",
  },
  {
    id: "scholar",
    title: "The Scholar",
    body: "A Rhodes Scholar at Oxford University.",
    detail:
      "A Rhodes Scholarship brought Rolle to Oxford, connecting academic ambition with a lifelong commitment to service.",
    source: "https://www.rollefoundation.org/our-mission-and-board-of-directors",
  },
  {
    id: "nfl",
    title: "The NFL",
    body: "Opportunity. Growth. Perspective.",
    detail:
      "The Tennessee Titans selected Rolle in the 2010 NFL Draft. His next chapter would take him beyond professional football.",
    source:
      "https://www.tennesseetitans.com/news/titans-draft-rhodes-scholar-fsu-s-myron-rolle-2244891",
  },
  {
    id: "medicine",
    title: "The Neurosurgeon",
    body: "A new calling. A life of service.",
    detail:
      "Rolle’s journey from football to neurosurgery reflects years of study, training and dedication to patients.",
    source:
      "https://www.hopkinsmedicine.org/news/articles/2024/11/myron-rolles-journey-from-football-to-brain-surgery",
  },
  {
    id: "mission",
    title: "The Mission",
    body: "Expanding access. Changing lives.",
    detail:
      "The Myron L. Rolle Foundation supports health, education and community development in the Bahamas and beyond.",
    source: "https://www.rollefoundation.org/",
  },
  {
    id: "portrait",
    title: "The Voice",
    body: "Health. Purpose. A lasting impact.",
    detail:
      "Through Health Is Wealth and The 2% Way, Rolle shares conversations about wellbeing and steady personal growth.",
    source: "https://playerstv.com/health-is-wealth-with-dr-myron-rolle-premieres-on-playerstv/",
  },
];
const foundation = "https://www.rollefoundation.org/";
export const MYRON_RESEARCH = [
  {
    id: "portrait",
    url: portrait.url,
    title: "Professional portrait",
    source: foundation + "our-mission-and-board-of-directors",
    placement: "Welcome / Profile",
    notes: "Identified as Dr. Myron L. Rolle on the Foundation board page.",
  },
  {
    id: "athlete",
    url: athlete.url,
    title: "Field to operating room",
    source: foundation,
    placement: "Landing / Journey",
    notes: "FSU jersey in an operating-room setting. Photographer permission required.",
  },
  {
    id: "medicine",
    url: medicine.url,
    title: "At the surgical microscope",
    source: foundation,
    placement: "Medicine chapter",
    notes: "Confirm subject identity, hospital authorization and patient privacy clearance.",
  },
  {
    id: "clinical",
    url: clinical.url,
    title: "Clinical portrait",
    source: foundation,
    placement: "Live / Medicine",
    notes: "Request original-resolution file and photographer credit.",
  },
  {
    id: "scholar",
    url: scholar.url,
    title: "Scholarship journey",
    source: foundation + "our-mission-and-board-of-directors",
    placement: "Scholar chapter",
    notes: "Confirm exact location and date before adding a specific caption.",
  },
  {
    id: "mission",
    url: mission.url,
    title: "Global health service",
    source: foundation,
    placement: "Mission",
    notes: "Rear-facing subject: identity and assignment context need confirmation.",
  },
  {
    id: "education",
    url: education.url,
    title: "FSU commencement",
    source:
      "https://med.fsu.edu/spotlight/home/rolle-tackles-next-chapter-attending-pediatric-neurosurgeon/fri-09192025-1135",
    placement: "Education / Leadership",
    notes: "Official FSU source; obtain promotional-use approval and attribution.",
  },
  {
    id: "nfl",
    url: nfl.url,
    title: "Titans draft archive",
    source: MYRON_CHAPTERS[2].source,
    placement: "NFL chapter",
    notes: "NFL/Titans terms require written permission for commercial reuse.",
  },
];
export function approvedMyronImage(
  content: Record<string, string> | undefined,
  id: string,
  custom?: string,
) {
  if (!isMyronImageApproved(content, id)) return "";
  return custom || MYRON_RESEARCH.find((x) => x.id === id)?.url || "";
}
/** Creator confirmed publication permission for these collected photos on 2026-10-19. */
export function isMyronImageApproved(content: Record<string, string> | undefined, id: string) {
  const approval = content?.[`myron.media.${id}.approved`];
  return approval === "1" || (approval === undefined && MYRON_RESEARCH.some((photo) => photo.id === id));
}
export function circleEntryPage(onboarded: boolean) {
  return onboarded ? "home" : "youreIn";
}
export function completeCircleDay(days: string[], day: string) {
  return [...new Set([...days, day])].sort();
}
export function circleStreak(days: string[], today: string) {
  let n = 0;
  const d = new Date(today + "T12:00:00");
  if (!days.includes(today)) d.setDate(d.getDate() - 1);
  while (days.includes(d.toISOString().slice(0, 10))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
export const MYRON_PAGES: Record<string, string> = {
  landing: "Landing",
  youreIn: "You’re In",
  interests: "Interests",
  home: "Home",
  journey: "The Journey",
  videos: "Health Is Wealth",
  live: "Live",
  challenge: "The 2% Way",
  social: "Socials",
  news: "Newsletters",
  foundation: "The Mission",
  community: "Community",
  saved: "Saved Content",
  notifications: "Notifications",
  profile: "More",
  settings: "Settings",
  privacy: "Privacy Preferences",
  ...Object.fromEntries(MYRON_CHAPTERS.map((x) => ["chapter-" + x.id, x.title])),
};
