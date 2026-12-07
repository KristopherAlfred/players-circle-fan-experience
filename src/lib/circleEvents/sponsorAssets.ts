import type { CSSProperties } from "react";
import dicksClean from "@/assets/sponsor-clean/dicks-full.svg.asset.json";
import stateFarmClean from "@/assets/sponsor-clean/state-farm-white.svg.asset.json";
import drPepperClean from "@/assets/sponsor-clean/dr-pepper-white.svg.asset.json";
import wilsonClean from "@/assets/sponsor-clean/wilson-white.svg.asset.json";
import adidasClean from "@/assets/sponsor-clean/adidas-original-public.png.asset.json";

export type SponsorIdentity = {
  id: string; name: string; primary_color: string; text_color: string; accent_color: string;
  svg_markup: string; logo_path: string; official_source: string; original_url?: string;
  status: "pending" | "approved" | "retired"; approved_by: string | null; approved_at: string | null;
  /** Official artwork variants: uploaded SVG markup or a hosted file, for dark and light surfaces. */
  logo_on_dark_svg?: string; logo_on_light_svg?: string; logo_on_dark_url?: string; logo_on_light_url?: string;
  variant_source?: string;
  /** "supplied" = colours provided by PlayersOS; "verified" = checked against the brand's own guidelines. */
  palette_status?: "supplied" | "verified" | string;
  /** "demo" = shown only as demo artwork; "verified" = validated official upload with brand approval. */
  verification?: "demo" | "verified" | string;
  variants?: unknown;
  brand_approval_reference?: string; brand_approver?: string; provenance_notes?: string;
  logo_scale?: number; backing?: "none" | "gradient" | string;
};

export type LogoSurface = "dark" | "light";
export type StoredLogo = { path: string; mime: string; width: number; height: number; variant: "original" | "on_dark" | "on_light" };

export function logoVariants(identity?: SponsorIdentity): Partial<Record<StoredLogo["variant"], StoredLogo>> {
  const raw = (identity?.variants ?? {}) as Record<string, Partial<StoredLogo> | undefined>;
  const out: Partial<Record<StoredLogo["variant"], StoredLogo>> = {};
  for (const v of ["original", "on_dark", "on_light"] as const) {
    const f = raw[v];
    if (f && typeof f.path === "string" && f.path && Number(f.width) > 0 && Number(f.height) > 0) out[v] = { path: f.path, mime: String(f.mime ?? ""), width: Number(f.width), height: Number(f.height), variant: v };
  }
  return out;
}

export const isVerifiedOfficial = (identity?: SponsorIdentity) => !!identity && identity.status === "approved" && !!identity.approved_at && identity.verification === "verified";

/** Validated upload for a surface: matching variant first, then the original. `preview` allows unapproved admin review. */
export function storedLogoFor(identity: SponsorIdentity | undefined, surface: LogoSurface, preview = false): StoredLogo | null {
  if (!identity || (!preview && !isVerifiedOfficial(identity))) return null;
  const v = logoVariants(identity);
  return (surface === "dark" ? v.on_dark : v.on_light) ?? v.original ?? null;
}

const preset = (id: string, name: string, primary_color: string, accent_color: string): SponsorIdentity => ({
  id, name, primary_color, text_color: "#FFFFFF", accent_color, svg_markup: "", logo_path: "",
  official_source: "", status: "pending", approved_by: null, approved_at: null,
});
export const SPONSOR_PRESETS = [
  preset("dicks", "DICK'S Sporting Goods", "#006554", "#101010"),
  preset("state-farm", "State Farm", "#E1261C", "#171717"),
  preset("adidas", "adidas", "#000000", "#343434"),
  preset("wilson", "Wilson", "#D71920", "#111111"),
  preset("dr-pepper", "Dr Pepper", "#8C1D40", "#F3E6D3"),
];

export function sponsorKey(name: string): string {
  if (/dick[’']?s/i.test(name)) return "dicks";
  if (/state\s*farm/i.test(name)) return "state-farm";
  if (/adidas/i.test(name)) return "adidas";
  if (/wilson/i.test(name)) return "wilson";
  if (/dr\.?\s*pepper/i.test(name)) return "dr-pepper";
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function resolveSponsor(name: string, approved: SponsorIdentity[]): SponsorIdentity | undefined {
  const key = sponsorKey(name);
  return approved.find(s => s.id === key && s.status === "approved") ?? SPONSOR_PRESETS.find(s => s.id === key);
}

export function approvedLogo(identity?: SponsorIdentity) {
  if (!identity || identity.status !== "approved" || !identity.official_source.startsWith("https://")) return null;
  if (identity.original_url && identity.approved_at) return identity.original_url;
  if (!identity.svg_markup || !identity.approved_by) return null;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(identity.svg_markup)}`;
}

const svgData = (markup: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
const safeUrl = (url?: string) => !!url && (url.startsWith("/__l5e/") || url.startsWith("https://"));

/** Approved official variant for dark event artwork, when the registry has one. */
export function darkSurfaceLogo(identity?: SponsorIdentity) {
  if (!identity || identity.status !== "approved" || !identity.approved_at) return null;
  if (identity.logo_on_dark_svg) return svgData(identity.logo_on_dark_svg);
  return safeUrl(identity.logo_on_dark_url) ? identity.logo_on_dark_url ?? null : null;
}

/** Artwork used on dark event surfaces: official dark variant first, then the approved original. */
export function eventSurfaceLogo(identity?: SponsorIdentity): { src: string; variant: "on-dark" | "original" } | null {
  const dark = darkSurfaceLogo(identity);
  if (dark) return { src: dark, variant: "on-dark" };
  const original = approvedLogo(identity);
  return original ? { src: original, variant: "original" } : null;
}

/** Registry status per artwork slot, for the admin library. */
export function variantStatus(identity: SponsorIdentity) {
  const has = (svg?: string, url?: string) => !!svg || safeUrl(url);
  return {
    original: !!logoVariants(identity).original || !!identity.svg_markup,
    onDark: !!logoVariants(identity).on_dark,
    onLight: !!logoVariants(identity).on_light,
    vector: Object.values(logoVariants(identity)).some(f => f?.mime === "image/svg+xml") || !!identity.svg_markup,
    legacyDemo: !!identity.original_url || has(identity.logo_on_dark_svg, identity.logo_on_dark_url),
    official: isVerifiedOfficial(identity),
    paletteVerified: identity.palette_status === "verified",
  };
}

/** Data-driven brand variables are shared by admin, studio and fan renderers. */
export function sponsorVariables(identity?: SponsorIdentity): CSSProperties {
  return identity ? { "--ce-brand": identity.primary_color, "--ce-brand-text": identity.text_color, "--ce-brand-accent": identity.accent_color } as CSSProperties : {};
}
/** Demo-only domain lookup for the optional Logo.dev preview fallback. Never treated as an approved official asset. */
export const SPONSOR_DEMO_DOMAINS: Record<string, string> = {
  dicks: "dickssportinggoods.com", "state-farm": "statefarm.com", adidas: "adidas.com", "dr-pepper": "drpepper.com", wilson: "wilson.com",
};
/** Demo-only transparent full wordmarks (public vector files, no baked background box), never a verified upload.
 * DICK'S keeps its own green panel (part of the mark); State Farm, Wilson and Dr Pepper use the single-colour white
 * reversal for dark/brand-colour cards. Shapes, spacing and viewBox are untouched.
 */
export function demoWordmark(name: string): { url: string; ratio: number } | null {
  const marks: Record<string, { url: string; ratio: number }> = {
    dicks: { url: dicksClean.url, ratio: 117 / 48 },
    "state-farm": { url: stateFarmClean.url, ratio: 200 / 27.769 },
    "dr-pepper": { url: drPepperClean.url, ratio: 353.787 / 229.379 },
    wilson: { url: wilsonClean.url, ratio: 768.571 / 191.429 },
    adidas: { url: adidasClean.url, ratio: 1 },
  };
  return marks[sponsorKey(name)] ?? null;
}
/** Logo.dev returns baked colour tiles for some brands; only domains verified to return a transparent mark are used. */
export const LOGO_DEV_TRANSPARENT = new Set(["adidas", "dr-pepper"]);
export function demoLogoUrl(name: string, surface: LogoSurface, token: string | undefined): string | null {
  const key = sponsorKey(name), domain = SPONSOR_DEMO_DOMAINS[key];
  if (!domain || !token || !LOGO_DEV_TRANSPARENT.has(key)) return null;
  return `https://img.logo.dev/${domain}?token=${encodeURIComponent(token)}&size=200&format=png&retina=true&theme=${surface}&fallback=404`;
}
