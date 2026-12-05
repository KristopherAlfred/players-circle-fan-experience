import { useContext, useEffect, useState, type CSSProperties } from "react";
import { demoLogoUrl, demoWordmark, storedLogoFor, type LogoSurface } from "@/lib/circleEvents/sponsorAssets";
import { SponsorReviewContext, useLogoUrl, useSponsorAsset } from "@/lib/circleEvents/useSponsorAsset";
import { BRAND_DOMAINS, brandMarkUrl, findBrand, isIconicSymbol } from "@/lib/circleEvents/brandCatalog";
import { logoSize, type LogoSlot } from "@/lib/circleEvents/logoBackground";
import { providerBrand } from "@/lib/brandStudio/brandfetch";
import { BrandIdentityContext } from "@/components/brandStudio/BrandIdentityContext";
import { useProviderBrand } from "@/components/brandStudio/useProviderBrand";

/** Curated originals win. Provider artwork is untouched, domain checked and concept-only, never campaign approval. */
export function SponsorLogo({ sponsor, slot = "card", surface = "dark", markOnly = false }: { sponsor: { name: string; logo_url?: string; confirmed?: boolean }; slot?: LogoSlot; surface?: LogoSurface; markOnly?: boolean }) {
  const identity = useSponsorAsset(sponsor.name);
  const review = useContext(SponsorReviewContext);
  const resolved = useContext(BrandIdentityContext);
  const matching = resolved?.canonical_name === sponsor.name ? resolved : null;
  const known = findBrand(sponsor.name);
  const domainMismatch = !!matching?.provider_metadata?.source_domain && !!known && matching.provider_metadata.source_domain !== BRAND_DOMAINS[known.name];
  const providerDomain = matching ? matching.provider_metadata?.source_domain : BRAND_DOMAINS[known?.name ?? ""];
  const cachedProvider = useProviderBrand(providerDomain).data;
  const stored = domainMismatch ? null : storedLogoFor(identity, surface, !!review);
  const storedUrl = useLogoUrl(stored?.path);
  const [failed, setFailed] = useState<string[]>([]);
  useEffect(() => setFailed([]), [sponsor.name]);
  const fail = (url: string) => setFailed(f => f.includes(url) ? f : [...f, url]);
  if (stored) {
    const scale = Math.min(1.6, Math.max(0.6, Number(identity?.logo_scale ?? 1) || 1));
    const size = logoSize(stored.width / stored.height, slot);
    const style = { "--logo-w": `${Math.round(size.width * scale)}px`, "--logo-h": `${Math.round(size.height * scale)}px` } as CSSProperties;
    return <span className="ce-logo" data-slot={slot} data-official="true" data-treatment="original" data-backing={identity?.backing === "gradient" ? "gradient" : "none"} data-variant={stored.variant} data-state={storedUrl ? "ready" : "loading"} style={style}>
      {storedUrl && <img className="ce-logo-img" src={storedUrl} alt={sponsor.name} draggable={false} />}
    </span>;
  }
  const fullMark = sponsor.confirmed === true || domainMismatch ? null : demoWordmark(sponsor.name);
  if (fullMark && !failed.includes(fullMark.url)) {
    const size = logoSize(fullMark.ratio, slot);
    return <span className="ce-logo" data-slot={slot} data-official="false" data-demo-source="supplied-original" data-treatment="original" data-backing="none" data-state="ready" style={{ "--logo-w": `${size.width}px`, "--logo-h": `${size.height}px` } as CSSProperties} title="Supplied full logo for demo preview — not a verified sponsorship">
      <img className="ce-logo-img" src={fullMark.url} alt={sponsor.name} draggable={false} onError={() => fail(fullMark.url)} />
    </span>;
  }
  // A company with a different verified domain must never borrow an identically named consumer brand's catalog mark.
  const provider = matching?.verified ? matching.provider_metadata?.provider : cachedProvider ?? (matching ? matching.provider_metadata?.provider : providerBrand(BRAND_DOMAINS[known?.name ?? ""]));
  const artwork = surface === "dark" ? provider?.onDark : provider?.onLight;
  if (sponsor.confirmed !== true && artwork && !failed.includes(artwork.url)) {
    const size = logoSize(artwork.ratio, slot);
    return <span className="ce-logo ce-logo-provider" data-slot={slot} data-official="false" data-demo-source="brandfetch" data-domain={provider?.domain} data-treatment="original" data-backing="none" data-state="ready" style={{ "--logo-w": `${size.width}px`, "--logo-h": `${size.height}px` } as CSSProperties} title="Brandfetch artwork — concept preview, not a confirmed partnership">
      <img className="ce-logo-img" src={artwork.url} alt={sponsor.name} draggable={false} onError={() => fail(artwork.url)} />
    </span>;
  }
  const token = import.meta.env.VITE_LOVABLE_CONNECTOR_LOGO_DEV_API_KEY as string | undefined;
  const demoUrl = sponsor.confirmed === true || domainMismatch ? null : demoLogoUrl(sponsor.name, surface, token);
  if (demoUrl && !failed.includes(demoUrl)) {
    const size = logoSize(1, slot);
    return <span className="ce-logo" data-slot={slot} data-official="false" data-demo-source="logo.dev" data-treatment="original" data-backing="none" data-state="ready" style={{ "--logo-w": `${size.height}px`, "--logo-h": `${size.height}px` } as CSSProperties}>
      <img className="ce-logo-img" src={demoUrl} alt={sponsor.name} draggable={false} loading="lazy" onError={() => fail(demoUrl)} />
    </span>;
  }
  const name = sponsor.name.trim();
  if (sponsor.confirmed !== true && name) {
    const raw = !matching || matching.provider_metadata?.source_domain === BRAND_DOMAINS[known?.name ?? ""] ? brandMarkUrl(name, token, 256) : null;
    const supplied = !!raw && !raw.includes("logo.dev");
    const url = raw && !failed.includes(raw) && (supplied || isIconicSymbol(name)) ? raw : null;
    return <span className="ce-logo-known" data-slot={slot} data-solo={url && !supplied && slot !== "row" ? "true" : undefined} data-official="false" data-demo-source={url ? "logo.dev" : "name-fallback"} data-needs-review={url ? undefined : "true"}>
      {url && <img src={url} crossOrigin="anonymous" alt={name} draggable={false} loading="lazy" data-wordmark={supplied || undefined} data-tone="original" onLoad={e => { if (!supplied && !hasTransparentEdges(e.currentTarget)) fail(url); }} onError={() => fail(url)} />}
      {!url && <b>{name}</b>}{url && !supplied && !markOnly && slot === "row" && <b>{name}</b>}
    </span>;
  }
  return <span className="ce-logo-missing" data-slot={slot} data-awaiting-upload="true">Official {name || "Sponsor"} logo required</span>;
}
/** Inspect transparency only. Never remove backgrounds, recolor, or alter another brand's artwork. */
function hasTransparentEdges(img: HTMLImageElement): boolean {
  try {
    const c = document.createElement("canvas"); c.width = 16; c.height = 16;
    const x = c.getContext("2d"); if (!x) return false;
    x.drawImage(img, 0, 0, 16, 16);
    const d = x.getImageData(0, 0, 16, 16).data;
    return [0, 15, 240, 255].every(i => (d[i * 4 + 3] ?? 255) < 20);
  } catch { return false; }
}
