import type { ExperienceNavTab } from "./experienceConfig";
import type { ExperienceTemplate } from "./experienceTemplates";
import { PLAYERSTV_CONTENT, PLAYERSTV_MEDIA } from "./playersTvContent";

/**
 * The Players Circle tab belongs to the PlayersTV app itself. Apps saved
 * before it existed only carry five tabs, so put it back when it's missing —
 * it sits just left of Profile, matching the studio's tab order.
 */
export function withPlayersCircleTab(tabs: ExperienceNavTab[]): ExperienceNavTab[] {
  if (tabs.some(t => t.pageKey === "foundation" || t.id === "circle")) return tabs;
  const circle: ExperienceNavTab = { id: "circle", label: "Circle", icon: "crown", pageKey: "foundation" };
  const at = tabs.findIndex(t => t.pageKey === "profile");
  return at === -1 ? [...tabs, circle] : [...tabs.slice(0, at), circle, ...tabs.slice(at)];
}

export const PLAYERSTV_TEMPLATE: ExperienceTemplate = {
  id: "playerstv",
  label: "PlayersTV — The Players Circle",
  athlete: "PlayersTV",
  vibe: "Athlete-owned television, original shows, culture and community",
  tags: ["fan-apps", "dark", "bold", "sport"],
  photo: PLAYERSTV_MEDIA.landing,
  swatches: ["#101010", "#242424", "#ED3035", "#FAFAFA"],
  theme: { bg: "#101010", bgGradientFrom: "#101010", bgGradientVia: "#242424", bgGradientTo: "#101010", accent: "#ED3035", accentHover: "#F85A5E", text: "#FAFAFA", muted: "#A0A0A0", buttonBg: "#ED3035", buttonText: "#FAFAFA", buttonRadius: 8, useGradientBg: false },
  effects: { glow: false, particles: false, shimmer: false, vignette: true, noise: false, animatedGradient: false, glassmorphism: true },
  brand: { wordmark: "PlayersTV", tagline: "THE ATHLETE-OWNED MEDIA NETWORK", logoSrc: PLAYERSTV_MEDIA.logo, showLogoImage: true, logoTint: false, wordmarkColor: "#FAFAFA" },
  landing: { heroImage: PLAYERSTV_MEDIA.landing, headline: "PlayersTV", subhead: "THE ATHLETE-OWNED MEDIA NETWORK", body: PLAYERSTV_CONTENT.description, ctaLabel: "Join the Players Circle", ctaBg: "#242424", ctaText: "#FAFAFA", features: [], accentColor: "#ED3035", unlockHeadline: "JOIN THE PLAYERS CIRCLE", unlockBody: "Connect with PlayersTV’s original shows, athlete stories and culture." },
  creator: { enabled: false, name: "PlayersTV", handle: "@playerstv", photo: PLAYERSTV_MEDIA.landing, videoPoster: PLAYERSTV_MEDIA.hero, videoSrc: "", followerCount: "", bio: PLAYERSTV_CONTENT.description, features: [], socials: PLAYERSTV_CONTENT.socials.map(s => ({ id: s.id, platform: s.id, url: s.url })), featured: [], ctaLabel: "Join the Players Circle" },
};