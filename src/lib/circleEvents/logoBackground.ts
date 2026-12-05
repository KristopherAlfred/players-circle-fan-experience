/**
 * Raster logo preparation for approved sponsor originals.
 * Only the fake-transparency matte is removed: white/checkerboard regions that touch the image edge,
 * or enclosed regions that contain the checkerboard pattern. Uniform enclosed white (real artwork such
 * as Dr Pepper lettering or the State Farm oval rings) is kept untouched.
 */
export type LogoTreatment = "original" | "reverse" | "plate" | "keyline";
export type LogoAnalysis = { meanLuminance: number; outlineLuminance: number; lightShare: number; monochrome: boolean };
export type LogoSlot = "card" | "feature" | "hero" | "strip" | "row";

type Checker = { size: number; ox: number; oy: number; parity: number };
const isGray = (lo: number, hi: number) => lo >= 212 && hi <= 247 && hi - lo <= 10;

/** Finds the baked-in "transparency" checkerboard that many exported PNG logos carry. */
export function detectCheckerboard(data: Uint8ClampedArray, width: number, height: number): Checker | null {
  const px = (x: number, y: number) => { const o = (y * width + x) * 4; const r = data[o] ?? 0, g = data[o + 1] ?? 0, b = data[o + 2] ?? 0; return [Math.min(r, g, b), Math.max(r, g, b)] as const; };
  const runs = (get: (i: number) => readonly [number, number], length: number) => {
    const found: { start: number; len: number }[] = []; let start = -1;
    for (let i = 0; i <= length; i++) {
      const v = i < length ? get(i) : [0, 0] as const;
      const gray = i < length && isGray(v[0], v[1]);
      if (gray && start < 0) start = i;
      if (!gray && start >= 0) { found.push({ start, len: i - start }); start = -1; }
    }
    return found.filter(r => r.start > 0 && r.start + r.len < length);
  };
  const row = runs(i => px(i, Math.min(2, height - 1)), width), col = runs(i => px(Math.min(2, width - 1), i), height);
  const all = [...row, ...col].map(r => r.len).sort((a, b) => a - b);
  const size = all[Math.floor(all.length / 2)] ?? 0;
  if (row.length < 3 || size < 4 || all.filter(l => Math.abs(l - size) <= 1).length < all.length * 0.7) return null;
  const mod = (v: number) => ((v % size) + size) % size;
  const ox = mod(row[0]?.start ?? 0), oy = mod(col[0]?.start ?? (row[0]?.start ?? 0));
  let even = 0, odd = 0;
  for (let y = 0; y < Math.min(height, size * 3); y++) for (let x = 0; x < width; x += 3) {
    const [lo, hi] = px(x, y);
    if (!isGray(lo, hi)) continue;
    if (((Math.floor((x - ox) / size) + Math.floor((y - oy) / size)) & 1) === 0) even++; else odd++;
  }
  if (even + odd < 50 || Math.max(even, odd) < (even + odd) * 0.8) return null;
  return { size, ox, oy, parity: even >= odd ? 0 : 1 };
}

export function clearLogoMatte(data: Uint8ClampedArray, width: number, height: number) {
  const n = width * height;
  const lo = new Uint8Array(n), hi = new Uint8Array(n);
  for (let p = 0; p < n; p++) {
    const r = data[p * 4] ?? 0, g = data[p * 4 + 1] ?? 0, b = data[p * 4 + 2] ?? 0;
    lo[p] = Math.min(r, g, b); hi[p] = Math.max(r, g, b);
  }
  const light = (p: number) => (lo[p] ?? 0) >= 210 && (hi[p] ?? 0) - (lo[p] ?? 0) <= 14;
  const checker = detectCheckerboard(data, width, height);
  const matte = new Uint8Array(n), queue = new Int32Array(n);
  let end = 0;
  if (checker) {
    // Flood only through pixels that agree with the checkerboard pattern: real white artwork sitting
    // on a "gray" square disagrees, so letters and counters filled with genuine white are never crossed.
    const { size, ox, oy, parity } = checker;
    const consistent = (p: number) => {
      const l = lo[p] ?? 0, h = hi[p] ?? 0;
      const x = p % width, y = (p - x) / width;
      const grayCell = ((Math.floor((x - ox) / size) + Math.floor((y - oy) / size)) & 1) === parity;
      return grayCell ? isGray(l, h) : l >= 244 && h - l <= 8;
    };
    const seed = (p: number) => { if (!matte[p] && consistent(p)) { matte[p] = 1; queue[end++] = p; } };
    for (let x = 0; x < width; x++) { seed(x); seed((height - 1) * width + x); }
    for (let y = 0; y < height; y++) { seed(y * width); seed(y * width + width - 1); }
    // Enclosed transparent counters (the inside of an "o") are found from solid gray checker cores.
    for (let y = 2; y < height - 2; y++) for (let x = 2; x < width - 2; x++) {
      const p = y * width + x;
      if (matte[p] || !isGray(lo[p] ?? 0, hi[p] ?? 0)) continue;
      let core = true;
      for (let dy = -2; dy <= 2 && core; dy++) for (let dx = -2; dx <= 2; dx++) { const q = p + dy * width + dx; if (!isGray(lo[q] ?? 0, hi[q] ?? 0)) { core = false; break; } }
      if (core) seed(p);
    }
    let start = 0;
    while (start < end) {
      const p = queue[start++] ?? 0, x = p % width;
      if (x > 0) seed(p - 1); if (x < width - 1) seed(p + 1);
      if (p >= width) seed(p - width); if (p + width < n) seed(p + width);
    }
  } else {
    // Plain white matte: flood from the edges, sealing hairline outline gaps with a 1px barrier.
    const barrier = new Uint8Array(n);
    for (let p = 0; p < n; p++) {
      if (light(p)) continue;
      const x = p % width, y = (p - x) / width;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && nx < width && ny >= 0 && ny < height) barrier[ny * width + nx] = 1;
      }
    }
    const seed = (p: number) => { if (!matte[p] && light(p) && !barrier[p]) { matte[p] = 1; queue[end++] = p; } };
    // Border pixels always seed, so a 1px page-white frame around a lockup is removed too.
    const border = (p: number) => { if (!matte[p] && light(p)) { matte[p] = 1; queue[end++] = p; } };
    for (let x = 0; x < width; x++) { border(x); border((height - 1) * width + x); }
    for (let y = 0; y < height; y++) { border(y * width); border(y * width + width - 1); }
    let start = 0;
    while (start < end) {
      const p = queue[start++] ?? 0, x = p % width;
      if (x > 0) seed(p - 1); if (x < width - 1) seed(p + 1);
      if (p >= width) seed(p - width); if (p + width < n) seed(p + width);
    }
  }
  // Absorb compression noise and the pale anti-aliasing ring bordering the matte. Pure white is never
  // absorbed here, so genuine white artwork that touches an outline gap stays intact.
  for (let pass = 0; pass < 6; pass++) {
    const grow: number[] = [];
    for (let p = 0; p < n; p++) {
      const l = lo[p] ?? 0, h = hi[p] ?? 0;
      if (matte[p] || l < 190 || h - l > 45 || (l >= 250 && h - l <= 4)) continue;
      const x = p % width;
      if ((x > 0 && matte[p - 1]) || (x < width - 1 && matte[p + 1]) || (p >= width && matte[p - width]) || (p + width < n && matte[p + width])) grow.push(p);
    }
    for (const p of grow) matte[p] = 1;
  }
  for (let p = 0; p < n; p++) if (matte[p]) data[p * 4 + 3] = 0;
  removeSpecks(data, width, height);
  // Unblend the remaining fringe from the old light matte so edges stay crisp on dark cards.
  for (let p = 0; p < n; p++) {
    const o = p * 4;
    if ((data[o + 3] ?? 0) === 0) continue;
    const x = p % width, y = (p - x) / width;
    let fringe = false;
    for (let dy = -1; dy <= 1 && !fringe; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < width && ny >= 0 && ny < height && (data[(ny * width + nx) * 4 + 3] ?? 0) === 0) { fringe = true; break; }
    }
    if (!fringe) continue;
    const r = data[o] ?? 0, g = data[o + 1] ?? 0, b = data[o + 2] ?? 0;
    const alpha = Math.max(255 - r, 255 - g, 255 - b) / 255;
    if (alpha >= 1) continue;
    if (alpha <= 0.04) { data[o + 3] = 0; continue; }
    data[o] = Math.round(255 - (255 - r) / alpha); data[o + 1] = Math.round(255 - (255 - g) / alpha); data[o + 2] = Math.round(255 - (255 - b) / alpha);
    data[o + 3] = Math.round(alpha * 255);
  }
}

/** Drops pale islands left by noisy checkerboards (specks, seams); artwork joined to ink is kept. */
function removeSpecks(data: Uint8ClampedArray, width: number, height: number) {
  const n = width * height;
  let opaque = 0;
  for (let p = 0; p < n; p++) if ((data[p * 4 + 3] ?? 0) > 16) opaque++;
  const seen = new Uint8Array(n), queue = new Int32Array(n);
  for (let seed = 0; seed < n; seed++) {
    if (seen[seed] || (data[seed * 4 + 3] ?? 0) <= 16) continue;
    let start = 0, end = 0, pale = 0, lightness = 0;
    seen[seed] = 1; queue[end++] = seed;
    while (start < end) {
      const p = queue[start++] ?? 0, o = p * 4;
      const x = p % width, y = (p - x) / width;
      const l = Math.min(data[o] ?? 0, data[o + 1] ?? 0, data[o + 2] ?? 0), h = Math.max(data[o] ?? 0, data[o + 1] ?? 0, data[o + 2] ?? 0);
      lightness += l; if (l >= 190 && h - l <= 30) pale++;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy, q = ny * width + nx;
        if (nx >= 0 && nx < width && ny >= 0 && ny < height && !seen[q] && (data[q * 4 + 3] ?? 0) > 16) { seen[q] = 1; queue[end++] = q; }
      }
    }
    const speck = end <= Math.max(24, n * 0.00004) && lightness / end > 120;
    const paleIsland = pale >= end * 0.9 && end < opaque * 0.03;
    if (speck || paleIsland) for (let i = 0; i < end; i++) data[(queue[i] ?? 0) * 4 + 3] = 0;
  }
}

export function logoBounds(data: Uint8ClampedArray, width: number, height: number) {
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if ((data[(y * width + x) * 4 + 3] ?? 0) <= 16) continue;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return x1 < 0 ? { x: 0, y: 0, width, height } : { x: x0, y: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
}

const channel = (c: number) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
export const luminance = (r: number, g: number, b: number) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
export const contrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
export function hexLuminance(hex: string) {
  const v = Number.parseInt(hex.replace("#", ""), 16);
  return Number.isNaN(v) ? 0 : luminance((v >> 16) & 255, (v >> 8) & 255, v & 255);
}
/** Mix of the brand primary with near-black: the tone a logo actually sits on in event artwork. */
export function cardBackground(primary: string, ink = "#0B0B0B", share = 0.6) {
  const p = Number.parseInt(primary.replace("#", ""), 16), k = Number.parseInt(ink.replace("#", ""), 16);
  if (Number.isNaN(p) || Number.isNaN(k)) return ink;
  const mix = (s: number) => Math.round(((p >> s) & 255) * share + ((k >> s) & 255) * (1 - share));
  return `#${[16, 8, 0].map(s => mix(s).toString(16).padStart(2, "0")).join("")}`;
}

export function analyzeLogo(data: Uint8ClampedArray, width: number, height: number): LogoAnalysis {
  let count = 0, lightCount = 0, lumSum = 0, outlineSum = 0, outlineCount = 0, ir = 0, ig = 0, ib = 0, inkCount = 0;
  for (let p = 0; p < width * height; p++) {
    const o = p * 4;
    if ((data[o + 3] ?? 0) <= 128) continue;
    const r = data[o] ?? 0, g = data[o + 1] ?? 0, b = data[o + 2] ?? 0, l = luminance(r, g, b);
    count++; lumSum += l;
    if (Math.min(r, g, b) >= 200 && Math.max(r, g, b) - Math.min(r, g, b) <= 24) lightCount++; else { ir += r; ig += g; ib += b; inkCount++; }
    const x = p % width;
    const edge = (x > 0 && (data[o - 1] ?? 0) <= 16) || (x < width - 1 && (data[o + 7] ?? 0) <= 16) || (data[o - width * 4 + 3] ?? 0) <= 16 || (data[o + width * 4 + 3] ?? 0) <= 16;
    if (edge) { outlineSum += l; outlineCount++; }
  }
  let near = 0;
  if (inkCount) {
    const mr = ir / inkCount, mg = ig / inkCount, mb = ib / inkCount;
    for (let p = 0; p < width * height; p++) {
      const o = p * 4;
      if ((data[o + 3] ?? 0) <= 128) continue;
      const r = data[o] ?? 0, g = data[o + 1] ?? 0, b = data[o + 2] ?? 0;
      if (Math.min(r, g, b) >= 200 && Math.max(r, g, b) - Math.min(r, g, b) <= 24) continue;
      if (Math.hypot(r - mr, g - mg, b - mb) <= 80) near++;
    }
  }
  const lightShare = count ? lightCount / count : 0;
  return {
    meanLuminance: count ? lumSum / count : 0,
    outlineLuminance: outlineCount ? outlineSum / outlineCount : 0,
    lightShare,
    monochrome: inkCount > 0 && lightShare < 0.03 && near / inkCount >= 0.9,
  };
}

/** Contrast-aware presentation: keep official colours when legible, otherwise reverse single-colour marks or add a soft backing. */
export function chooseTreatment(a: LogoAnalysis, background: string): LogoTreatment {
  const bg = hexLuminance(background);
  if (contrast(a.outlineLuminance, bg) >= 3) return "original";
  if (a.lightShare >= 0.45 && contrast(a.meanLuminance, bg) >= 4.5) return "original";
  if (a.monochrome) return "reverse";
  return a.outlineLuminance > 0.12 ? "plate" : "keyline";
}

/** One-colour reverse of a single-colour mark: shapes and transparency stay exact, only the ink becomes white. */
export function reverseLogo(data: Uint8ClampedArray) {
  for (let o = 0; o < data.length; o += 4) if ((data[o + 3] ?? 0) > 0) { data[o] = 255; data[o + 1] = 255; data[o + 2] = 255; }
}

const SLOTS: Record<LogoSlot, { area: number; minH: number; maxH: number; maxW: number }> = {
  card: { area: 5200, minH: 24, maxH: 58, maxW: 176 },
  feature: { area: 10000, minH: 32, maxH: 84, maxW: 250 },
  hero: { area: 8200, minH: 30, maxH: 76, maxW: 224 },
  strip: { area: 2600, minH: 20, maxH: 42, maxW: 128 },
  row: { area: 1000, minH: 14, maxH: 34, maxW: 52 },
};
/** Equal optical area per slot: wide wordmarks get width, compact marks get height, never one fixed box. */
export function logoSize(aspect: number, slot: LogoSlot) {
  const s = SLOTS[slot], ratio = aspect > 0 && Number.isFinite(aspect) ? aspect : 2.5;
  let height = Math.min(s.maxH, Math.max(s.minH, Math.sqrt(s.area / ratio)));
  let width = height * ratio;
  if (width > s.maxW) { width = s.maxW; height = width / ratio; }
  return { width: Math.round(width), height: Math.round(height) };
}
