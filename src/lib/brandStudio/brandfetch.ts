/** Browser-safe provider selection. Logo API URLs are hotlinked, never downloaded or rehosted. */
export type ProviderLogo = { url: string; type: string; theme: string; format: string; ratio: number };
export type ProviderBrand = {
  domain: string; name: string; color: string; onDark: ProviderLogo | null; onLight: ProviderLogo | null;
  source: "brandfetch"; checkedAt: string; status: "reviewed-domain" | "needs-review"; version: string;
};
const checkedAt = "2026-11-30T16:01:27Z";
// Public-safe domain palette catalog. Actual provider asset URLs live in the expiring database cache,
// not source code; Logo API helper URLs failed the browser test and are intentionally not used.
export const BRANDFETCH_CATALOG: Record<string, ProviderBrand> = {
  "coca-cola.com": { domain: "coca-cola.com", name: "Coca-Cola", color: "#F40000", onDark: null, onLight: null, source: "brandfetch", checkedAt, status: "reviewed-domain", version: "1" },
  "nike.com": { domain: "nike.com", name: "Nike", color: "#111111", onDark: null, onLight: null, source: "brandfetch", checkedAt, status: "reviewed-domain", version: "1" },
  "pepsi.com": { domain: "pepsi.com", name: "Pepsi", color: "#0000FE", onDark: null, onLight: null, source: "brandfetch", checkedAt, status: "reviewed-domain", version: "1" },
  // Brandfetch currently has only the compact chicken symbol, not the requested Chick-fil-A script wordmark.
  "chick-fil-a.com": { domain: "chick-fil-a.com", name: "Chick-fil-A", color: "#E2163D", onDark: null, onLight: null, source: "brandfetch", checkedAt, status: "needs-review", version: "1" },
};
export function providerBrand(domain: string | null | undefined) { return domain ? BRANDFETCH_CATALOG[domain] ?? null : null; }
export type BrandfetchRecord = {
  domain: string; name: string; claimed?: boolean; verified?: boolean;
  logos?: { type: string; theme: string; formats: { src: string; format: string; width?: number; height?: number; background?: string }[] }[];
  colors?: { hex: string; type: string }[];
};
/** Never use a parent company's record, an opaque icon, or a logo from a different domain. */
export function selectBrandfetch(record: BrandfetchRecord, domain: string, now = new Date()): ProviderBrand | null {
  if (record.domain.toLowerCase().replace(/^www\./, "") !== domain || !record.name?.trim()) return null;
  const select = (theme: string): ProviderLogo | null => {
    for (const entry of record.logos ?? []) {
      if (!["logo", "wordmark"].includes(entry.type) || entry.theme !== theme) continue;
      const formats = [...entry.formats].sort((a, b) => Number(b.format === "svg") - Number(a.format === "svg"));
      for (const f of formats) {
        const ratio = f.width && f.height ? f.width / f.height : 0;
        // API type alone is not a quality guarantee: reject compact/unknown geometry and opaque artwork.
        if (ratio < 1.4 || !["svg", "png"].includes(f.format) || f.background !== "transparent") continue;
        try { const u = new URL(f.src); if (u.protocol !== "https:" || u.hostname !== "cdn.brandfetch.io") continue; } catch { continue; }
        return { url: f.src, ratio, type: entry.type, theme, format: f.format };
      }
    }
    return null;
  };
  const onDark = select("light"), onLight = select("dark");
  const color = record.colors?.find(c => ["brand", "primary", "accent"].includes(c.type) && /^#[0-9a-f]{6}$/i.test(c.hex))?.hex ?? "#2B2D33";
  return { domain, name: record.name, color, onDark, onLight, source: "brandfetch", checkedAt: now.toISOString(), status: onDark || onLight ? "reviewed-domain" : "needs-review", version: now.toISOString() };
}