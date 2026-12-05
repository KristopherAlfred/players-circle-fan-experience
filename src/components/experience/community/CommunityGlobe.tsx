import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { GLOBE_IDLE_MS, stepGlobeMotion } from "@/lib/communityGlobeMotion";
import { WORLD_PATHS, WORLD_TEXTURE_H, WORLD_TEXTURE_W } from "./worldPaths";
import {
  COMMUNITY_CITIES,
  COMMUNITY_EVENTS,
  type CommunityCity,
  type MapMode,
  levelForZoom,
} from "@/lib/playersTvCommunity";

/**
 * The PlayersTV community globe: a real WebGL Earth the fan can spin, pinch and
 * fly into. Continents are drawn from the offline world outlines in worldPaths.ts
 * so nothing is fetched at runtime.
 *
 * This module imports three.js, so it must only ever be loaded in the browser —
 * the community shell lazy-loads it after hydration.
 */

const R = 1;
const MIN_ZOOM = 1;
const MAX_ZOOM = 3.6;
/** Zoom used when a fan taps an event: close enough to read the neighbourhood. */
const EVENT_ZOOM = 2.45;

/** lat/lng -> position on a sphere of `radius`, matching worldPaths' equirectangular texture. */
function toVector(lat: number, lng: number, radius = R, out = new THREE.Vector3()) {
  const az = (Math.PI * (lng + 180)) / 180;
  const po = (Math.PI * (90 - lat)) / 180;
  return out.set(-radius * Math.cos(az) * Math.sin(po), radius * Math.cos(po), radius * Math.sin(az) * Math.sin(po));
}

/** Seeded PRNG so the globe looks identical on every mount (and in every preview). */
function prng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MASK_W = 720;
const MASK_H = 360;
let landMaskCache: Uint8ClampedArray | null = null;
/** Low-res land/ocean mask drawn from the offline world outlines. */
function landMask() {
  if (landMaskCache) return landMaskCache;
  const canvas = document.createElement("canvas");
  canvas.width = MASK_W;
  canvas.height = MASK_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.scale(MASK_W / WORLD_TEXTURE_W, MASK_H / WORLD_TEXTURE_H);
  ctx.fillStyle = "#fff";
  ctx.fill(new Path2D(WORLD_PATHS), "evenodd");
  landMaskCache = ctx.getImageData(0, 0, MASK_W, MASK_H).data;
  return landMaskCache;
}
function isLand(mask: Uint8ClampedArray, lat: number, lng: number) {
  const x = Math.min(MASK_W - 1, Math.max(0, Math.floor(((lng + 180) / 360) * MASK_W)));
  const y = Math.min(MASK_H - 1, Math.max(0, Math.floor(((90 - lat) / 180) * MASK_H)));
  return mask[(y * MASK_W + x) * 4 + 3] > 100;
}

/** Glossy black planet with continents drawn as a fine silver dot matrix. */
let earthCanvasCache: HTMLCanvasElement | null = null;
function makeEarthTexture() {
  const canvas = earthCanvas();
  if (!canvas) return null;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Draw the planet once per page and reuse it, so re-opening the tab is instant. */
export function earthCanvas() {
  if (earthCanvasCache) return earthCanvasCache;
  const W = WORLD_TEXTURE_W;
  const H = WORLD_TEXTURE_H;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  const mask = landMask();
  if (!ctx || !mask) return null;

  ctx.fillStyle = "#030305";
  ctx.fillRect(0, 0, W, H);

  // Faint red graticule.
  ctx.strokeStyle = "rgba(255,40,52,0.16)";
  ctx.lineWidth = 1.2;
  for (let i = 1; i < 12; i++) {
    const y = (H / 12) * i;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  for (let i = 0; i < 24; i++) {
    const x = (W / 24) * i;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }

  // Dark land body so the dot matrix reads as continents, then the dots.
  ctx.fillStyle = "#0d0e12";
  ctx.fill(new Path2D(WORLD_PATHS), "evenodd");

  const step = 6;
  for (let y = step / 2; y < H; y += step) {
    const lat = 90 - (y / H) * 180;
    // Keep the dot spacing even on the sphere: fewer dots toward the poles.
    const stretch = 1 / Math.max(0.18, Math.cos((lat * Math.PI) / 180));
    for (let x = step / 2; x < W; x += step * stretch) {
      const lng = (x / W) * 360 - 180;
      if (!isLand(mask, lat, lng)) continue;
      ctx.fillStyle = "rgba(178,184,198,0.85)";
      ctx.beginPath();
      ctx.arc(x, y, 1.75, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.strokeStyle = "rgba(200,206,220,0.18)";
  ctx.lineWidth = 1;
  ctx.stroke(new Path2D(WORLD_PATHS));
  earthCanvasCache = canvas;
  return canvas;
}

function makeGlowTexture() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,0.55)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

/**
 * City lights: dense, tight sparkles around each community city plus a fine
 * scatter across land, brighter the closer it is to an active city.
 */
function buildActivityPoints() {
  const rand = prng(20261111);
  const positions: number[] = [];
  const phases: number[] = [];
  const sizes: number[] = [];
  const colors: number[] = [];
  const v = new THREE.Vector3();
  const hot = new THREE.Color("#ff2a34");
  const mid = new THREE.Color("#e0141e");
  const low = new THREE.Color("#c8222c");
  const push = (lat: number, lng: number, size: number, tone: THREE.Color) => {
    toVector(Math.max(-88, Math.min(88, lat)), lng, R + 0.006, v);
    positions.push(v.x, v.y, v.z);
    phases.push(rand());
    sizes.push(size);
    colors.push(tone.r, tone.g, tone.b);
  };

  for (const city of COMMUNITY_CITIES) {
    const density = Math.max(18, Math.min(150, Math.round(city.members / 520)));
    const spread = 1.4 + Math.min(2.6, city.members / 36000);
    push(city.lat, city.lng, 0.05, hot);
    for (let i = 0; i < density; i++) {
      const r = Math.pow(rand(), 1.6) * spread;
      const a = rand() * Math.PI * 2;
      push(city.lat + Math.sin(a) * r, city.lng + Math.cos(a) * r * 1.3, 0.013 + rand() * 0.014, r < spread * 0.35 ? hot : mid);
    }
  }

  const mask = landMask();
  if (mask) {
    let placed = 0;
    for (let tries = 0; tries < 60000 && placed < 3200; tries++) {
      const lat = rand() * 140 - 58;
      const lng = rand() * 360 - 180;
      if (!isLand(mask, lat, lng)) continue;
      let near = Infinity;
      for (const c of COMMUNITY_CITIES) near = Math.min(near, Math.hypot(c.lat - lat, (c.lng - lng) * 0.8));
      const keep = near < 10 ? 1 : near < 24 ? 0.6 : 0.22;
      if (rand() > keep) continue;
      placed++;
      push(lat, lng, 0.016 + rand() * 0.012, near < 9 ? mid : low);
    }
  }
  return { positions: new Float32Array(positions), phases: new Float32Array(phases), sizes: new Float32Array(sizes), colors: new Float32Array(colors) };
}

const POINT_VERT = `
attribute float aPhase;
attribute float aSize;
attribute vec3 aColor;
uniform float uTime;
uniform float uReveal;
uniform float uScale;
varying float vAlpha;
varying vec3 vColor;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float pulse = 0.5 + 0.5 * sin(uTime * 1.5 + aPhase * 6.2831);
  vAlpha = (0.55 + 0.45 * pulse) * uReveal;
  vColor = aColor;
  float px = aSize * uScale * (0.8 + 0.35 * pulse) / max(0.2, -mv.z);
  gl_PointSize = clamp(px, 1.0, 90.0);
  gl_Position = projectionMatrix * mv;
}`;

const POINT_FRAG = `
varying float vAlpha;
varying vec3 vColor;
uniform float uAlpha;
void main() {
  float d = length(gl_PointCoord - vec2(0.5));
  float a = smoothstep(0.5, 0.0, d) * vAlpha * uAlpha;
  if (a < 0.012) discard;
  vec3 c = mix(vColor, vec3(1.0, 0.86, 0.86), smoothstep(0.18, 0.0, d) * 0.7);
  gl_FragColor = vec4(c, a);
}`;

/** Points are sized in drawing-buffer pixels, so the scale follows the canvas. */
function pixelScale(state: { size: { height: number }; viewport: { dpr: number } }) {
  const px = state.size.height * (state.viewport.dpr || 1);
  return px / (2 * Math.tan(THREE.MathUtils.degToRad(40) / 2));
}

function ActivityPoints({ mode, reducedMotion }: { mode: MapMode; reducedMotion: boolean }) {
  const data = useMemo(buildActivityPoints, []);
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(data.positions, 3));
    g.setAttribute("aPhase", new THREE.BufferAttribute(data.phases, 1));
    g.setAttribute("aSize", new THREE.BufferAttribute(data.sizes, 1));
    g.setAttribute("aColor", new THREE.BufferAttribute(data.colors, 3));
    return g;
  }, [data]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((state) => {
    const m = matRef.current;
    if (!m) return;
    const target = mode === "heatmap" ? 1 : 0.12;
    m.uniforms.uReveal.value += (target - m.uniforms.uReveal.value) * 0.08;
    m.uniforms.uScale.value = pixelScale(state);
    m.uniforms.uTime.value = reducedMotion ? 0 : state.clock.elapsedTime;
  });

  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={matRef}
        vertexShader={POINT_VERT}
        fragmentShader={POINT_FRAG}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        uniforms={{ uTime: { value: 0 }, uReveal: { value: 1 }, uScale: { value: 588 }, uAlpha: { value: 1 } }}
      />
    </points>
  );
}

/** Soft red heat blobs sized by how active each city's community is. */
function HeatClusters({ mode, reducedMotion }: { mode: MapMode; reducedMotion: boolean }) {
  const glow = useMemo(makeGlowTexture, []);
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const geometry = useMemo(() => {
    const positions: number[] = [];
    const phases: number[] = [];
    const sizes: number[] = [];
    const colors: number[] = [];
    const v = new THREE.Vector3();
    const hot = new THREE.Color("#ff0a12");
    const mid = new THREE.Color("#b80c14");
    const low = new THREE.Color("#5f1018");
    for (const city of COMMUNITY_CITIES) {
      toVector(city.lat, city.lng, R + 0.02, v);
      positions.push(v.x, v.y, v.z);
      phases.push((city.lat * 7.13 + city.lng * 3.7) % 1);
      sizes.push(city.members > 40000 ? 0.085 : city.members > 15000 ? 0.06 : 0.04);
      const tone = city.members > 40000 ? hot : city.members > 15000 ? mid : low;
      colors.push(tone.r, tone.g, tone.b);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(positions), 3));
    g.setAttribute("aPhase", new THREE.BufferAttribute(new Float32Array(phases), 1));
    g.setAttribute("aSize", new THREE.BufferAttribute(new Float32Array(sizes), 1));
    g.setAttribute("aColor", new THREE.BufferAttribute(new Float32Array(colors), 3));
    return g;
  }, []);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((state) => {
    const m = matRef.current;
    if (!m) return;
    const target = mode === "heatmap" ? 1 : 0;
    m.uniforms.uReveal.value += (target - m.uniforms.uReveal.value) * 0.08;
    m.uniforms.uScale.value = pixelScale(state);
    m.uniforms.uTime.value = reducedMotion ? 0 : state.clock.elapsedTime;
  });

  if (!glow) return null;
  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={matRef}
        vertexShader={POINT_VERT}
        fragmentShader={POINT_FRAG}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        uniforms={{ uTime: { value: 0 }, uReveal: { value: 1 }, uScale: { value: 588 }, uAlpha: { value: 0.26 } }}
      />
    </points>
  );
}

/**
 * Markers for the Events Map and Athletes Near You modes. Both sets stay mounted
 * and fade, so switching modes never rebuilds the globe.
 */
function CityMarkers({
  mode,
  selectedCityId,
  onSelectCity,
}: {
  mode: MapMode;
  selectedCityId: string | null;
  onSelectCity: (id: string) => void;
}) {
  const [hovered, setHovered] = useState<string | null>(null);
  const groups = useMemo(() => {
    const v = new THREE.Vector3();
    return COMMUNITY_CITIES.map(city => {
      const position = toVector(city.lat, city.lng, R + 0.012, new THREE.Vector3()).clone();
      const outward = v.copy(position).normalize().clone();
      const eventCount = COMMUNITY_EVENTS.filter(e => e.cityId === city.id).length;
      return { city, position, outward, eventCount };
    });
  }, []);

  const eventsMode = mode === "events";
  const athletesMode = mode === "athletes";
  const visible = eventsMode || athletesMode;

  return (
    <group>
      {groups.map(({ city, position, outward, eventCount }) => {
        const isHot = selectedCityId === city.id || hovered === city.id;
        const showPin = eventsMode ? eventCount > 0 : true;
        const scale = visible && showPin ? (isHot ? 1.5 : 1) : 0.0001;
        return (
          <group key={city.id} position={position} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), outward)}>
            <group
              scale={[scale, scale, scale]}
              onPointerOver={(ev) => { ev.stopPropagation(); setHovered(city.id); }}
              onPointerOut={() => setHovered(h => (h === city.id ? null : h))}
              onClick={(ev) => { ev.stopPropagation(); onSelectCity(city.id); }}
            >
              <mesh position={[0, 0.05, 0]}>
                <sphereGeometry args={[0.017, 16, 16]} />
                <meshBasicMaterial color={athletesMode ? "#e8edf3" : "#ff202c"} transparent opacity={visible ? 0.95 : 0} />
              </mesh>
              <mesh position={[0, 0.012, 0]} rotation={[Math.PI, 0, 0]}>
                <coneGeometry args={[0.011, 0.05, 12]} />
                <meshBasicMaterial color={athletesMode ? "#c7d2de" : "#ff202c"} transparent opacity={visible ? 0.8 : 0} />
              </mesh>
              <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.026, 0.034, 24]} />
                <meshBasicMaterial color="#ff202c" transparent opacity={visible ? (isHot ? 0.85 : 0.35) : 0} side={THREE.DoubleSide} />
              </mesh>
            </group>
          </group>
        );
      })}
    </group>
  );
}

/** The glass location card that rides on the selected city. */
export type PinPosition = { x: number; y: number; visible: boolean };
/** Screen positions (percent of the globe box) of every event marker. */
export type EventPin = { id: string; x: number; y: number; front: number };
export type GlobeControls = { zoomBy: (factor: number) => void; flyTo: (cityId: string) => void };

/** Spread a city's events into a small cluster so each one is its own tappable marker. */
export const EVENT_SPOTS = (() => {
  const byCity = new Map<string, number>();
  return COMMUNITY_EVENTS.flatMap(ev => {
    const city = COMMUNITY_CITIES.find(c => c.id === ev.cityId);
    if (!city) return [];
    const n = byCity.get(city.id) ?? 0;
    byCity.set(city.id, n + 1);
    const a = n * 2.4 + 0.7;
    const r = n === 0 ? 0 : 0.9 + n * 0.35;
    return [{ id: ev.id, lat: city.lat + Math.sin(a) * r, lng: city.lng + Math.cos(a) * r * 1.25 }];
  });
})();

/** Light column + expanding target rings that mark the exact spot of a chosen event. */
function EventBeacon({ lat, lng, reducedMotion }: { lat: number; lng: number; reducedMotion: boolean }) {
  const group = useRef<THREE.Group>(null);
  const rings = useRef<THREE.Mesh[]>([]);
  const beam = useRef<THREE.Mesh>(null);
  const { position, quaternion } = useMemo(() => {
    const p = toVector(lat, lng, R + 0.003);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), p.clone().normalize());
    return { position: p, quaternion: q };
  }, [lat, lng]);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    rings.current.forEach((m, i) => {
      if (!m) return;
      const k = reducedMotion ? 0.5 : ((t * 0.7 + i / 3) % 1);
      m.scale.setScalar(0.4 + k * 2.2);
      (m.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.85;
    });
    if (beam.current) (beam.current.material as THREE.MeshBasicMaterial).opacity = 0.55 + Math.sin(t * 4) * 0.15;
  });
  return (
    <group ref={group} position={position} quaternion={quaternion}>
      {[0, 1, 2].map(i => (
        <mesh key={i} ref={el => { if (el) rings.current[i] = el; }}>
          <ringGeometry args={[0.018, 0.022, 48]} />
          <meshBasicMaterial color="#ff3b46" transparent depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <mesh>
        <circleGeometry args={[0.012, 24]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <mesh ref={beam} position={[0, 0, 0.12]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.002, 0.009, 0.24, 12, 1, true]} />
        <meshBasicMaterial color="#ff4d57" transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  );
}

/** Deep-space backdrop: a few hundred faint stars around the planet. */
function Starfield({ reducedMotion }: { reducedMotion: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const geometry = useMemo(() => {
    const rand = prng(77);
    const pts: number[] = [];
    for (let i = 0; i < 520; i++) {
      const u = rand() * 2 - 1, t = rand() * Math.PI * 2, r = 5 + rand() * 6;
      const s = Math.sqrt(1 - u * u);
      pts.push(r * s * Math.cos(t), r * u, r * s * Math.sin(t) - 4);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pts), 3));
    return g;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame((_, d) => { if (ref.current && !reducedMotion) ref.current.rotation.y += Math.min(d, 0.05) * 0.01; });
  return (
    <points ref={ref} geometry={geometry}>
      <pointsMaterial color="#ffd9dc" size={0.022} sizeAttenuation transparent opacity={0.55} depthWrite={false} />
    </points>
  );
}

/** Expanding sonar rings on every event location — the planet feels alive. */
function EventRipples({ mode, reducedMotion }: { mode: MapMode; reducedMotion: boolean }) {
  const spots = useMemo(() => EVENT_SPOTS.map((s, i) => {
    const pos = toVector(s.lat, s.lng, R + 0.004, new THREE.Vector3());
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), pos.clone().normalize());
    return { id: s.id, pos, q, phase: (i * 0.37) % 1 };
  }), []);
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  useFrame((state) => {
    const t = reducedMotion ? 0.5 : state.clock.elapsedTime;
    const boost = mode === "events" ? 1 : 0.55;
    spots.forEach((s, i) => {
      const m = refs.current[i];
      if (!m) return;
      const p = (t * 0.45 + s.phase) % 1;
      const sc = 0.012 + p * 0.05;
      m.scale.set(sc, sc, sc);
      (m.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.75 * boost;
    });
  });
  return (
    <group>
      {spots.map((s, i) => (
        <mesh key={s.id} ref={(el) => { refs.current[i] = el; }} position={s.pos} quaternion={s.q}>
          <ringGeometry args={[0.78, 1, 32]} />
          <meshBasicMaterial color="#ff3a44" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

/** A thin holographic scan band sweeping pole to pole. */
function ScanSweep({ reducedMotion }: { reducedMotion: boolean }) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  useFrame((state) => { if (mat.current) mat.current.uniforms.uT.value = reducedMotion ? -2 : state.clock.elapsedTime; });
  return (
    <mesh scale={1.008}>
      <sphereGeometry args={[R, 64, 64]} />
      <shaderMaterial
        ref={mat}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        uniforms={{ uT: { value: 0 } }}
        vertexShader={`varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP = position; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`}
        fragmentShader={`uniform float uT; varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ float band = mod(uT*0.22, 2.6) - 1.3; float d = abs(vP.y - band); float a = smoothstep(0.05, 0.0, d) * 0.55 + smoothstep(0.22, 0.0, d) * 0.12; float facing = max(0.0, dot(vN, vV)); float hex = step(0.92, fract(vP.y*42.0)) * 0.05 * smoothstep(0.3,0.0,d); gl_FragColor = vec4(1.0, 0.18, 0.24, (a + hex) * facing); }`}
      />
    </mesh>
  );
}

/** Faint arcs between cities with a light travelling along them. */
function LightTrails({ reducedMotion }: { reducedMotion: boolean }) {
  const pairs = useMemo(() => {
    const pick = (id: string) => COMMUNITY_CITIES.find(c => c.id === id)!;
    return [
      ["los-angeles", "new-york"],
      ["waco", "atlanta"],
      ["london", "lagos"],
      ["tokyo", "sydney"],
      ["mexico-city", "rio"],
    ].map(([a, b]) => ({ a: pick(a), b: pick(b) }));
  }, []);

  const curves = useMemo(
    () =>
      pairs.map(({ a, b }) => {
        const start = toVector(a.lat, a.lng, R + 0.01);
        const end = toVector(b.lat, b.lng, R + 0.01);
        const mid = start.clone().add(end).multiplyScalar(0.5).normalize().multiplyScalar(R + 0.28);
        return new THREE.QuadraticBezierCurve3(start, mid, end);
      }),
    [pairs],
  );

  const lines = useMemo(
    () => curves.map(curve => new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(curve.getPoints(48)),
      new THREE.LineBasicMaterial({ color: "#ff202c", transparent: true, opacity: 0.16 }),
    )),
    [curves],
  );
  const dotRefs = useRef<(THREE.Mesh | null)[]>([]);

  useFrame((state) => {
    if (reducedMotion) return;
    const t = state.clock.elapsedTime;
    curves.forEach((curve, i) => {
      const mesh = dotRefs.current[i];
      if (!mesh) return;
      const p = ((t * 0.12 + i * 0.27) % 1);
      mesh.position.copy(curve.getPoint(p));
      const m = mesh.material as THREE.MeshBasicMaterial;
      m.opacity = Math.sin(p * Math.PI) * 0.9;
    });
  });

  return (
    <group>
      {curves.map((curve, i) => (
        <group key={i}>
          <primitive object={lines[i]} />
          <mesh ref={(el) => { dotRefs.current[i] = el; }}>
            <sphereGeometry args={[0.008, 10, 10]} />
            <meshBasicMaterial color="#ffd7d9" transparent opacity={0} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function GlobeScene({
  mode,
  selectedCityId,
  onSelectCity,
  reducedMotion,
  zoomRef,
  rotationRef,
  resetSignal,
  onLevel,
  onPin,
  onEventPins,
  onCityPins,
  pinCityId,
  focusEventId,
  lastTouchRef,
  onReady,
}: {
  lastTouchRef: { current: number };
  onReady?: () => void;
  focusEventId?: string | null;
  onEventPins?: (pins: EventPin[]) => void;
  onCityPins?: (pins: EventPin[]) => void;
  pinCityId?: string | null;
  mode: MapMode;
  selectedCityId: string | null;
  onSelectCity: (id: string) => void;
  reducedMotion: boolean;
  zoomRef: { current: number };
  rotationRef: { current: { x: number; y: number; vx: number; vy: number } };
  resetSignal: number;
  onLevel: (level: string) => void;
  onPin?: (pin: PinPosition) => void;
}) {
  const earth = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Group>(null);
  const { camera } = useThree();
  const texture = useMemo(makeEarthTexture, []);
  const selected = useMemo(() => COMMUNITY_CITIES.find(c => c.id === selectedCityId) ?? null, [selectedCityId]);
  const pinCity = useMemo(() => COMMUNITY_CITIES.find(c => c.id === (selectedCityId || pinCityId)) ?? null, [selectedCityId, pinCityId]);
  const pinScratch = useRef(new THREE.Vector3()).current;
  const lastPin = useRef<PinPosition | null>(null);
  const lastPinTime = useRef(0);
  const lastEventsTime = useRef(0);
  const eventVectors = useMemo(() => EVENT_SPOTS.map(sp => ({ id: sp.id, v: toVector(sp.lat, sp.lng, R + 0.01, new THREE.Vector3()) })), []);
  const cityVectors = useMemo(() => COMMUNITY_CITIES.map(city => ({ id: city.id, v: toVector(city.lat, city.lng, R + 0.025, new THREE.Vector3()) })), []);

  // A new selection flies the planet around so the chosen city faces the camera.
  const focus = useRef<{ x: number; y: number } | null>(null);
  /** Spot the camera sways around while an event is open, instead of drifting away from it. */
  const anchor = useRef<{ x: number; y: number; phase: number } | null>(null);
  const readySent = useRef(false);
  useEffect(() => {
    if (!selected) return;
    const az = (Math.PI * (selected.lng + 180)) / 180;
    const po = (Math.PI * (90 - selected.lat)) / 180;
    focus.current = { x: Math.PI / 2 - po, y: -az + Math.PI / 2 };
    anchor.current = { ...focus.current, phase: 0 };
    rotationRef.current.vx = 0;
    rotationRef.current.vy = 0;
    // Fly in toward the chosen city instead of sitting at arm's length.
    zoomRef.current = Math.max(zoomRef.current, 2.05);
  }, [selected, zoomRef, rotationRef]);

  // Tapping an event flies the camera to that exact spot and drops a beacon on it.
  const focusSpot = useMemo(() => EVENT_SPOTS.find(sp => sp.id === focusEventId) ?? null, [focusEventId]);
  useEffect(() => {
    if (!focusSpot) return;
    const az = (Math.PI * (focusSpot.lng + 180)) / 180;
    const po = (Math.PI * (90 - focusSpot.lat)) / 180;
    focus.current = { x: Math.PI / 2 - po, y: -az + Math.PI / 2 };
    anchor.current = { ...focus.current, phase: 0 };
    rotationRef.current.vx = 0;
    rotationRef.current.vy = 0;
    zoomRef.current = EVENT_ZOOM;
  }, [focusSpot, zoomRef, rotationRef]);
  useEffect(() => { if (!focusSpot && !selected) anchor.current = null; }, [focusSpot, selected]);

  useEffect(() => {
    if (resetSignal > 0) {
      focus.current = { x: 0.38, y: 0.12 };
      anchor.current = null;
      zoomRef.current = 1;
    }
  }, [resetSignal, zoomRef]);

  useFrame((state, delta) => {
    // Decorative orbit follows elapsed time even in a slower editor preview.
    // This is not a collision simulation: a 250ms cap prevents a hidden-tab jump.
    const dt = Math.min(0.25, delta);
    const rot = rotationRef.current;

    if (focus.current) {
      rot.x += (focus.current.x - rot.x) * Math.min(1, dt * 3.2);
      rot.y += (focus.current.y - rot.y) * Math.min(1, dt * 3.2);
      if (Math.abs(focus.current.x - rot.x) < 0.01 && Math.abs(focus.current.y - rot.y) < 0.01) {
        rot.x = focus.current.x;
        rot.y = focus.current.y;
        focus.current = null;
      }
    } else {
      const idle = performance.now() - lastTouchRef.current > GLOBE_IDLE_MS;
      if (!idle && anchor.current && (Math.abs(rot.vy) > 0.05 || Math.abs(rot.vx) > 0.05)) {
        // The fan dragged the globe away: stop pulling them back to the event.
        anchor.current = null;
      }
      stepGlobeMotion(rot, dt, idle, reducedMotion, anchor.current);
    }
    if (!readySent.current) { readySent.current = true; onReady?.(); }

    if (earth.current) {
      earth.current.rotation.x = rot.x;
      earth.current.rotation.y = rot.y;
      earth.current.position.y = reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 0.6) * 0.018;
    }
    if (ring.current && !reducedMotion) {
      ring.current.rotation.z += dt * 0.12;
      ring.current.rotation.x = 1.22 + Math.sin(state.clock.elapsedTime * 0.25) * 0.05;
    }

    const zoom = zoomRef.current;
    const dist = 3.7 / zoom;
    camera.position.z += (dist - camera.position.z) * Math.min(1, dt * 4);
    onLevel(levelForZoom(zoom));

    // Project every event marker so the DOM layer can draw tappable event pins.
    if (onEventPins && earth.current && state.clock.elapsedTime - lastEventsTime.current > 0.05) {
      lastEventsTime.current = state.clock.elapsedTime;
      const out: EventPin[] = [];
      for (const ev of eventVectors) {
        pinScratch.copy(ev.v).applyEuler(earth.current.rotation);
        pinScratch.y += earth.current.position.y;
        const front = pinScratch.z;
        if (front < 0.12) continue;
        const ndc = pinScratch.clone().project(camera);
        if (Math.abs(ndc.x) > 1.05 || Math.abs(ndc.y) > 1.05) continue;
        out.push({ id: ev.id, x: (ndc.x * 0.5 + 0.5) * 100, y: (-ndc.y * 0.5 + 0.5) * 100, front });
      }
      onEventPins(out);
      if (onCityPins) {
        const cities: EventPin[] = [];
        for (const city of cityVectors) {
          pinScratch.copy(city.v).applyEuler(earth.current.rotation);
          pinScratch.y += earth.current.position.y;
          if (pinScratch.z < 0.25) continue;
          const ndc = pinScratch.clone().project(camera);
          if (Math.abs(ndc.x) > 0.85 || Math.abs(ndc.y) > 0.85) continue;
          cities.push({ id: city.id, x: (ndc.x * 0.5 + 0.5) * 100, y: (-ndc.y * 0.5 + 0.5) * 100, front: pinScratch.z });
        }
        onCityPins(cities);
      }
    }

    // Report where the selected city sits on screen so the glass card can ride on it.
    if (onPin && earth.current) {
      if (pinCity) {
        toVector(pinCity.lat, pinCity.lng, R + 0.02, pinScratch);
        pinScratch.applyEuler(earth.current.rotation);
        const ndc = pinScratch.clone().project(camera);
        const visible = pinScratch.z > 0.04 && Math.abs(ndc.x) < 0.92 && Math.abs(ndc.y) < 0.9;
        const x = (ndc.x * 0.5 + 0.5) * 100;
        const y = (-ndc.y * 0.5 + 0.5) * 100;
        const last = lastPin.current;
        const moved = !last || last.visible !== visible || Math.abs(last.x - x) > 0.6 || Math.abs(last.y - y) > 0.6;
        if (moved && state.clock.elapsedTime - lastPinTime.current > 0.08) {
          lastPinTime.current = state.clock.elapsedTime;
          lastPin.current = { x, y, visible };
          onPin({ x, y, visible });
        }
      } else if (lastPin.current) {
        lastPin.current = null;
        onPin({ x: 50, y: 50, visible: false });
      }
    }
  });

  return (
    <>
      <ambientLight intensity={0.35} color="#d8dde8" />
      <directionalLight position={[-3, 3, 4]} intensity={0.9} color="#ffffff" />
      <directionalLight position={[4, -2, -1]} intensity={1.1} color="#ff202c" />
      <group ref={earth}>
        <mesh>
          <sphereGeometry args={[R, 96, 96]} />
          <meshStandardMaterial
            map={texture ?? undefined}
            emissiveMap={texture ?? undefined}
            emissive="#ffffff"
            emissiveIntensity={0.8}
            roughness={0.55}
            metalness={0.25}
            color={texture ? "#ffffff" : "#0b0c10"}
          />
        </mesh>
        <ActivityPoints mode={mode} reducedMotion={reducedMotion} />
        <HeatClusters mode={mode} reducedMotion={reducedMotion} />
        <CityMarkers mode={mode} selectedCityId={selectedCityId} onSelectCity={onSelectCity} />
        <LightTrails reducedMotion={reducedMotion} />
        <EventRipples mode={mode} reducedMotion={reducedMotion} />
        <ScanSweep reducedMotion={reducedMotion} />
        {focusSpot && <EventBeacon key={focusSpot.id} lat={focusSpot.lat} lng={focusSpot.lng} reducedMotion={reducedMotion} />}
      </group>
      <Starfield reducedMotion={reducedMotion} />
      {/* Glass rim: icy white on the lit upper-left edge, hot red everywhere else. */}
      <mesh scale={1.004}>
        <sphereGeometry args={[R, 72, 72]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          vertexShader={`varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`}
          fragmentShader={`varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - max(0.0, dot(vN, vV)), 3.2); float lit = smoothstep(-0.1, 0.85, dot(vN, normalize(vec3(-0.55, 0.75, 0.2)))); vec3 c = mix(vec3(1.0, 0.1, 0.14), vec3(0.82, 0.9, 1.0), lit); gl_FragColor = vec4(c, f * 1.25); }`}
        />
      </mesh>
      {/* Red atmosphere bloom outside the rim. */}
      <mesh scale={1.14}>
        <sphereGeometry args={[R, 48, 48]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          vertexShader={`varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`}
          fragmentShader={`varying vec3 vN; void main(){ float f = pow(max(0.0, 0.72 - abs(vN.z)), 2.2); gl_FragColor = vec4(1.0, 0.1, 0.15, f * 0.5); }`}
        />
      </mesh>
      {/* Tilted orbital rings. */}
      <group ref={ring} rotation={[1.22, 0.32, 0]}>
        <mesh>
          <torusGeometry args={[1.42, 0.006, 8, 200]} />
          <meshBasicMaterial color="#ff2a34" transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <mesh rotation={[0.1, -0.12, 0]}>
          <torusGeometry args={[1.52, 0.0025, 8, 200]} />
          <meshBasicMaterial color="#ff6a72" transparent opacity={0.35} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      </group>
    </>
  );
}

/** Shared Players Circle visual shell; consumers supply their own data and controls. */
export function CommunityGlobeSurface({ reducedMotion, children }: { reducedMotion: boolean; children?: React.ReactNode }) {
  const texture = useMemo(makeEarthTexture, []);
  useEffect(() => () => texture?.dispose(), [texture]);
  const mode: MapMode = "heatmap";
  return <group>
        <mesh>
          <sphereGeometry args={[R, 96, 96]} />
          <meshStandardMaterial
            map={texture ?? undefined}
            emissiveMap={texture ?? undefined}
            emissive="#ffffff"
            emissiveIntensity={0.8}
            roughness={0.55}
            metalness={0.25}
            color={texture ? "#ffffff" : "#0b0c10"}
          />
        </mesh>
        <ActivityPoints mode={mode} reducedMotion={reducedMotion} />
        <HeatClusters mode={mode} reducedMotion={reducedMotion} />
    {children}
  </group>;
}

export function CommunityGlobeAtmosphere({ reducedMotion, showRings = true }: { reducedMotion: boolean; showRings?: boolean }) {
  const ring = useRef<THREE.Group>(null);
  useFrame((state, delta) => {
    if (!ring.current || reducedMotion) return;
    ring.current.rotation.z += Math.min(delta, 0.25) * 0.12;
    ring.current.rotation.x = 1.22 + Math.sin(state.clock.elapsedTime * 0.25) * 0.05;
  });
  return <>
      {/* Glass rim: icy white on the lit upper-left edge, hot red everywhere else. */}
      <mesh scale={1.004}>
        <sphereGeometry args={[R, 72, 72]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          vertexShader={`varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`}
          fragmentShader={`varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - max(0.0, dot(vN, vV)), 3.2); float lit = smoothstep(-0.1, 0.85, dot(vN, normalize(vec3(-0.55, 0.75, 0.2)))); vec3 c = mix(vec3(1.0, 0.1, 0.14), vec3(0.82, 0.9, 1.0), lit); gl_FragColor = vec4(c, f * 1.25); }`}
        />
      </mesh>
      {/* Red atmosphere bloom outside the rim. */}
      <mesh scale={1.14}>
        <sphereGeometry args={[R, 48, 48]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          vertexShader={`varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`}
          fragmentShader={`varying vec3 vN; void main(){ float f = pow(max(0.0, 0.72 - abs(vN.z)), 2.2); gl_FragColor = vec4(1.0, 0.1, 0.15, f * 0.5); }`}
        />
      </mesh>
      {/* Tilted orbital rings. */}
      <group ref={ring} visible={showRings} rotation={[1.22, 0.32, 0]}>
        <mesh>
          <torusGeometry args={[1.42, 0.006, 8, 200]} />
          <meshBasicMaterial color="#ff2a34" transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <mesh rotation={[0.1, -0.12, 0]}>
          <torusGeometry args={[1.52, 0.0025, 8, 200]} />
          <meshBasicMaterial color="#ff6a72" transparent opacity={0.35} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      </group>
  </>;
}

export type CommunityGlobeProps = {
  mode: MapMode;
  selectedCityId: string | null;
  onSelectCity: (id: string) => void;
  reducedMotion: boolean;
  resetSignal: number;
  onLevel: (level: string) => void;
  onPin?: (pin: PinPosition) => void;
  /** City the glass card rides on when nothing is selected. */
  pinCityId?: string | null;
  onEventPins?: (pins: EventPin[]) => void;
  onCityPins?: (pins: EventPin[]) => void;
  controlsRef?: { current: GlobeControls | null };
  /** Event the camera should fly to and mark with a beacon. */
  focusEventId?: string | null;
  /** Fires after the first real frame, so the shell can swap out its instant poster. */
  onReady?: () => void;
  /** Fires if the browser drops the 3D context; the shell keeps showing the poster. */
  onLost?: () => void;
};

export default function CommunityGlobe(props: CommunityGlobeProps) {
  const wrap = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const zoomRef = useRef(1);
  const rotationRef = useRef({ x: 0.38, y: 0.12, vx: 0, vy: 0 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ distance: number; zoom: number } | null>(null);
  const drag = useRef<{ x: number; y: number; moved: number } | null>(null);
  const lastTouch = useRef(0);

  // WebGL is expensive: stop rendering when the phone preview scrolls the globe
  // out of view or the tab is hidden.
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(entries => setVisible(entries[0]?.isIntersecting ?? true), { rootMargin: "120px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const next = zoomRef.current * (1 - event.deltaY * 0.0011);
      zoomRef.current = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, next));
      lastTouch.current = performance.now();
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const setZoom = (next: number) => {
    zoomRef.current = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, next));
  };

  useEffect(() => {
    if (!props.controlsRef) return;
    props.controlsRef.current = {
      zoomBy: (f) => { setZoom(zoomRef.current * f); lastTouch.current = performance.now(); },
      flyTo: (id) => { props.onSelectCity(id); },
    };
    return () => { if (props.controlsRef) props.controlsRef.current = null; };
  });

  const onPointerDown = (event: React.PointerEvent) => {
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { distance: Math.hypot(a.x - b.x, a.y - b.y), zoom: zoomRef.current };
    } else {
      drag.current = { x: event.clientX, y: event.clientY, moved: 0 };
    }
    lastTouch.current = performance.now();
  };

  const onPointerMove = (event: React.PointerEvent) => {
    const prev = pointers.current.get(event.pointerId);
    if (!prev) return;
    const next = { x: event.clientX, y: event.clientY };
    pointers.current.set(event.pointerId, next);
    lastTouch.current = performance.now();

    if (pointers.current.size >= 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch.current.distance > 8) setZoom(pinch.current.zoom * (distance / pinch.current.distance));
      return;
    }
    if (!drag.current) return;
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    drag.current.moved += Math.abs(dx) + Math.abs(dy);
    rotationRef.current.vy = dx * 0.012;
    rotationRef.current.vx = dy * 0.012;
    rotationRef.current.y += dx * 0.0075;
    rotationRef.current.x += dy * 0.006;
    rotationRef.current.x = Math.max(-0.9, Math.min(0.9, rotationRef.current.x));
  };

  const endPointer = (event: React.PointerEvent) => {
    pointers.current.delete(event.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (pointers.current.size === 0) drag.current = null;
  };

  const onDoubleClick = () => {
    // Double tap flies toward wherever the fan is looking.
    const rot = rotationRef.current;
    const lat = rot.x * (180 / Math.PI);
    const lng = ((-rot.y + Math.PI / 2) * (180 / Math.PI)) - 180;
    let best: CommunityCity | null = null;
    let bestDistance = Infinity;
    for (const city of COMMUNITY_CITIES) {
      const d = Math.hypot(city.lat - lat, ((city.lng - lng + 540) % 360) - 180);
      if (d < bestDistance) { bestDistance = d; best = city; }
    }
    if (best) props.onSelectCity(best.id);
    setZoom(Math.max(2.05, zoomRef.current * 1.35));
    lastTouch.current = performance.now();
  };

  return (
    <div
      ref={wrap}
      className="ptv-globe-wrap"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endPointer}
      onPointerCancel={endPointer}
      onDoubleClick={onDoubleClick}
      role="img"
      aria-label="Interactive PlayersTV community globe. Drag to spin, pinch or scroll to zoom, double tap to fly to a city."
    >
      <Canvas
        dpr={[1, 1.75]}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        camera={{ position: [0, 0, 3.7], fov: 40 }}
        frameloop={visible ? "always" : "never"}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener("webglcontextlost", () => props.onLost?.());
        }}
      >
        <Suspense fallback={null}>
          <GlobeScene
            mode={props.mode}
            selectedCityId={props.selectedCityId}
            onSelectCity={props.onSelectCity}
            reducedMotion={props.reducedMotion}
            zoomRef={zoomRef}
            rotationRef={rotationRef}
            resetSignal={props.resetSignal}
            onLevel={props.onLevel}
            onPin={props.onPin}
            onEventPins={props.onEventPins}
            onCityPins={props.onCityPins}
            pinCityId={props.pinCityId}
            focusEventId={props.focusEventId}
            lastTouchRef={lastTouch}
            onReady={props.onReady}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}
