import { BRAND_DOMAINS, findBrand } from "@/lib/circleEvents/brandCatalog";
import { SPONSOR_PRESETS } from "@/lib/circleEvents/sponsorAssets";
import { providerBrand, type ProviderBrand } from "./brandfetch";

/** Persisted brand identity. Logos are references to official files (curated library or Logo.dev CDN), never generated art. */
export type BrandIdentity = {
  domain: string; canonical_name: string; logo_square: string | null; logo_wordmark_light: string | null; logo_wordmark_dark: string | null;
  primary_color: string; secondary_color: string | null; accent_color: string | null;
  provenance: "curated-library" | "brandfetch" | "catalog+logo.dev-cdn" | "logo.dev-cdn" | "name-fallback"; verified: boolean; needs_review: boolean; synced_at: string;
  provider_metadata?: { source_domain?: string; provider?: ProviderBrand; runtime_status?: string; palette_source?: string; asset_status?: string; last_checked?: string; version?: string };
};

const PUBLIC_MAIL = new Set(["gmail.com", "googlemail.com", "yahoo.com", "outlook.com", "hotmail.com", "live.com", "icloud.com", "me.com", "aol.com", "proton.me", "protonmail.com", "gmx.com", "yandex.com", "mail.com", "msn.com"]);
const DOMAIN_RE = /^(?=.{3,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/;

export function normalizeDomain(v: string | null | undefined): string | null {
  const d = (v ?? "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[/?#]/)[0] ?? "";
  return DOMAIN_RE.test(d) ? d : null;
}
/** Company domain from a confirmed sign-in email; public mailbox providers never identify a company. */
export function companyDomainFromEmail(email: string | null | undefined, confirmed: boolean): string | null {
  if (!confirmed || !email?.includes("@")) return null;
  const d = normalizeDomain(email.split("@").pop()); return d && !PUBLIC_MAIL.has(d) ? d : null;
}
/** Exact domain → known brand (subdomains like corp.nike.com match nike.com). */
export function brandForDomain(domain: string): string | null {
  for (const [name, d] of Object.entries(BRAND_DOMAINS)) if (domain === d || domain.endsWith(`.${d}`)) return name;
  return null;
}

/** Build an identity from the verified domain and/or workspace name. Unknown brands are honest name fallbacks flagged for review. */
export function buildIdentity(input: { domain: string | null; orgName: string; orgColor?: string | null }, now = new Date()): BrandIdentity {
  const byDomain = input.domain ? brandForDomain(input.domain) : null;
  // A verified domain that maps to no known brand must not borrow a famous brand's identity from the workspace name.
  const known = byDomain ? findBrand(byDomain) : input.domain ? null : findBrand(input.orgName);
  const name = known?.name ?? input.orgName.trim();
  const curated = SPONSOR_PRESETS.find(p => p.name === name);
  const domain = input.domain ?? (known ? BRAND_DOMAINS[known.name] ?? null : null);
  const cdn = domain ? `https://img.logo.dev/${domain}` : null;
  const provider = providerBrand(known ? BRAND_DOMAINS[known.name] : domain);
  const provenance: BrandIdentity["provenance"] = curated ? "curated-library" : provider ? "brandfetch" : known && cdn ? "catalog+logo.dev-cdn" : cdn ? "logo.dev-cdn" : "name-fallback";
  return {
    domain: domain ?? `name:${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, canonical_name: name,
    logo_square: cdn, logo_wordmark_light: provider?.onLight?.url ?? null, logo_wordmark_dark: provider?.onDark?.url ?? null,
    primary_color: curated?.primary_color ?? provider?.color ?? known?.color ?? "#2B2D33", secondary_color: curated?.text_color ?? null, accent_color: curated?.accent_color ?? null,
    provenance, verified: false, needs_review: provenance !== "curated-library" && (!provider || provider.status === "needs-review"), synced_at: now.toISOString(),
    provider_metadata: { source_domain: known ? BRAND_DOMAINS[known.name] ?? domain ?? "" : domain ?? "", ...(provider ? { provider } : {}), palette_source: curated ? "PlayersTV curated" : provider ? "Brandfetch" : known ? "PlayersTV catalog" : "neutral fallback", asset_status: provider ? "domain-reviewed; not campaign approval" : "needs-review" },
  };
}

const hex = (c: string) => { const m = /^#?([0-9a-f]{6})$/i.exec(c.trim()); const n = parseInt(m?.[1] ?? "e1261c", 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const; };
const toHex = (r: number, g: number, b: number) => `#${[r, g, b].map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("")}`;
export function luminance(c: string) { const [r = 0, g = 0, b = 0] = hex(c).map(v => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }
export const contrast = (a: string, b: string) => { const [x = 0, y = 0] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

/** Accessible tokens: surfaces always darker than the brand colour; CTA text picks whichever of white/black reads best. */
export function brandPalette(primary: string) {
  const [r, g, b] = hex(primary);
  return {
    accent: toHex(r, g, b), surface: toHex(r * 0.22, g * 0.22, b * 0.22), overlay: `rgba(${Math.round(r * 0.3)},${Math.round(g * 0.3)},${Math.round(b * 0.3)},.78)`,
    border: `rgba(${r},${g},${b},.45)`, ctaText: contrast(primary, "#ffffff") >= contrast(primary, "#000000") ? "#ffffff" : "#000000",
  };
}
