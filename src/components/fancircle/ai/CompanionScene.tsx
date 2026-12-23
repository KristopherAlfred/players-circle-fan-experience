import { useEffect, useMemo, useRef, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { companion, landed, live, move, type CompanionState } from "@/lib/fancircle/ai/companion";
import { arc, LAP_SECONDS, lapPoint, lids, perch, poseFor, REST, spring, step, type Point, type Pose, type Spring } from "@/lib/fancircle/ai/companionMotion";
import { glassPalette, RUBY, teamColors, type Rgb } from "@/lib/fancircle/ai/teamColors";
import { bodyFragment, bodyVertex, bubbleFragment, bubbleVertex } from "./companionShaders";

/** The canvas is a square this many CSS pixels wide that flies as one piece; the ball fills `1 / HALF` of it. */
export const BOX = 320;
const HALF = 1.62;
const BUBBLES = 14;
/** Ball radius on screen while it travels with the fan. */
export const SMALL = 25;

type Bubble = { p: THREE.Vector3; v: THREE.Vector3; size: number; life: number };
const KEYS = Object.keys(REST) as (keyof Pose)[];
/** Eyelids snap; the body is loose and springy; the head is in between. */
const FEEL: Partial<Record<keyof Pose, [number, number]>> = { eyeL: [900, 1], eyeR: [900, 1], happy: [900, 1], open: [620, .85], lift: [320, .7], big: [170, .42], roll: [70, .52], yaw: [80, .62], pitch: [80, .62], lookX: [190, .8], lookY: [190, .8] };

function Companion({ box, calm }: { box: RefObject<HTMLDivElement | null>; calm: boolean }) {
  const gl = useThree(state => state.gl);
  const swarm = useRef<THREE.InstancedMesh>(null);
  const body = useRef<THREE.Mesh>(null);
  const shared = useMemo(() => ({ uDeep: { value: new THREE.Vector3(...RUBY.deep) }, uBody: { value: new THREE.Vector3(...RUBY.body) }, uRim: { value: new THREE.Vector3(...RUBY.rim) }, uGlow: { value: new THREE.Vector3(...RUBY.glow) }, uTime: { value: 0 }, uFine: { value: 1 } }), []);
  const uniforms = useMemo(() => ({ ...shared, uWobble: { value: .5 }, uStretch: { value: new THREE.Vector4(0, 1, 0, 1) }, uGlowUp: { value: .5 }, uSolid: { value: 0 }, uHead: { value: new THREE.Vector3() }, uEyes: { value: new THREE.Vector4(1, 1, 0, 0) }, uMouth: { value: new THREE.Vector4(.8, 1, 0, 0) }, uFace: { value: new THREE.Vector2() }, uAwake: { value: 1 } }), [shared]);
  // Built here rather than in JSX: the renderer copies uniform objects it is handed, and these change every frame.
  const glass = useMemo(() => new THREE.ShaderMaterial({ vertexShader: bodyVertex, fragmentShader: bodyFragment, uniforms, transparent: true, toneMapped: false }), [uniforms]);
  const droplet = useMemo(() => new THREE.ShaderMaterial({ vertexShader: bubbleVertex, fragmentShader: bubbleFragment, uniforms: shared, transparent: true, toneMapped: false }), [shared]);
  useEffect(() => () => { glass.dispose(); droplet.dispose(); }, [glass, droplet]);
  const s = useRef({
    pose: Object.fromEntries(KEYS.map(k => [k, spring(REST[k])])) as Record<keyof Pose, Spring>,
    x: spring(), y: spring(), size: spring(0), stretch: spring(1), dir: new THREE.Vector2(0, 1),
    feeling: "idle" as CompanionState, since: 0, blinkAt: 2, blinkFrom: -9, winkFrom: -9, bounceFrom: -9, lapFrom: -1, lapHome: null as Point | null,
    perch: 0, legFrom: -9, from: null as Point | null, restUntil: 0, placed: false, slotSeen: null as HTMLElement | null, slotRect: null as { x: number; y: number; r: number } | null, slotAt: -9,
    gaze: { x: 0, y: 0, until: 0 }, team: undefined as string | null | undefined, palette: glassPalette(null), slow: 0, frames: 0,
  });
  const bubbles = useMemo<Bubble[]>(() => Array.from({ length: BUBBLES }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), size: 0, life: 0 })), []);
  const matrix = useMemo(() => new THREE.Matrix4(), []);

  // Its eyes follow a finger or the mouse for a moment.
  useEffect(() => {
    const look = (e: PointerEvent) => { const host = box.current?.parentElement?.getBoundingClientRect(); if (!host) return; const g = s.current.gaze; g.x = Math.max(-1, Math.min(1, (e.clientX - host.left - live.at.x) / 170)); g.y = Math.max(-1, Math.min(1, -(e.clientY - host.top - live.at.y) / 210)); g.until = performance.now() + 1600; };
    window.addEventListener("pointermove", look, { passive: true }); window.addEventListener("pointerdown", look, { passive: true });
    return () => { window.removeEventListener("pointermove", look); window.removeEventListener("pointerdown", look); };
  }, [box]);
  useEffect(() => {
    const tidy = (e: Event) => { e.preventDefault(); box.current?.setAttribute("data-lost", "true"); }, back = () => box.current?.removeAttribute("data-lost");
    const el = gl.domElement; el.addEventListener("webglcontextlost", tidy); el.addEventListener("webglcontextrestored", back);
    return () => { el.removeEventListener("webglcontextlost", tidy); el.removeEventListener("webglcontextrestored", back); };
  }, [gl, box]);

  useFrame((_, raw) => {
    const el = box.current, host = el?.parentElement; if (!el || !host) return;
    const dt = Math.min(raw, .1), c = s.current, now = shared.uTime.value + dt, snap = companion(), clock = performance.now(); shared.uTime.value = now;

    // Colours glide to the chosen team's.
    if (c.team !== snap.prefs.teamId) { if (c.team !== undefined && snap.prefs.teamId) move("bounce"); c.team = snap.prefs.teamId; c.palette = glassPalette(teamColors(c.team)); }
    const ease = 1 - Math.exp(-dt * 3.2); const paint = (u: { value: THREE.Vector3 }, to: Rgb) => { u.value.x += (to[0] - u.value.x) * ease; u.value.y += (to[1] - u.value.y) * ease; u.value.z += (to[2] - u.value.z) * ease; };
    paint(shared.uDeep, c.palette.deep); paint(shared.uBody, c.palette.body); paint(shared.uRim, c.palette.rim); paint(shared.uGlow, c.palette.glow);

    if (c.feeling !== snap.state) { c.feeling = snap.state; c.since = now; if (snap.state === "excited" || snap.state === "success") burst(bubbles, snap.state === "excited" ? 9 : 5); }
    for (const m of live.moves.splice(0)) {
      if (m.move === "wink") c.winkFrom = now; else if (m.move === "blink") c.blinkFrom = now;
      else if (m.move === "bounce") { c.bounceFrom = now; c.stretch.v -= 7; }
      else if (calm) { c.winkFrom = now; landed(); } else { c.lapFrom = now; c.lapHome = null; }
    }

    // Where it should be.
    const w = host.clientWidth, h = host.clientHeight, size = { w, h };
    if (live.slot !== c.slotSeen || (live.slot && now - c.slotAt > .25)) {
      c.slotSeen = live.slot; c.slotAt = now;
      if (live.slot) { const a = live.slot.getBoundingClientRect(), b = host.getBoundingClientRect(); c.slotRect = { x: a.left - b.left + a.width / 2, y: a.top - b.top + a.height / 2, r: Math.min(a.width, a.height) / 2 }; } else c.slotRect = null;
    }
    const slot = c.slotRect; let goal: Point, radius = slot ? slot.r : SMALL, flying = false;
    if (c.lapFrom >= 0) {
      c.lapHome ??= { x: c.x.x, y: c.y.x }; const u = (now - c.lapFrom) / LAP_SECONDS; flying = true;
      goal = lapPoint(slot ?? c.lapHome, size, u); radius = Math.min(radius, slot ? 44 : SMALL + 5); if (u >= 1) { c.lapFrom = -1; landed(); c.winkFrom = now + .1; }
    } else if (slot) goal = slot;
    else {
      const hushed = clock < live.hushUntil || live.hold || calm;
      if (!c.from) { c.from = { x: c.placed ? c.x.x : w + 40, y: c.placed ? c.y.x : h * .3 }; c.legFrom = now; }
      const u = (now - c.legFrom) / 1.9, to = perch(c.perch, size); goal = u < 1 ? arc(c.from, to, size, u) : to; flying = u < 1;
      if (live.hold && !flying) goal = to;
      if (u >= 1 && c.restUntil < c.legFrom) c.restUntil = now + 4.5 + (c.perch * 7 % 5);
      if (u >= 1 && now > c.restUntil && !hushed && !snap.bubble) { c.from = to; c.perch++; c.legFrom = now; c.restUntil = 0; }
    }
    if (slot) c.from = null;
    if (!c.placed) { c.x.x = slot ? slot.x : w + 40; c.y.x = slot ? slot.y + 30 : goal.y; c.size.x = slot ? radius * .6 : radius; c.placed = true; }
    const k = calm ? 400 : flying ? 150 : 62, z = calm ? 1 : flying ? .9 : .66; step(c.x, goal.x, k, z, dt); step(c.y, goal.y, k, z, dt); step(c.size, radius, 60, .72, dt);

    // What it expresses.
    const t = now - c.since, pose = poseFor(c.feeling, t, now, live.level, calm);
    if (now > c.blinkAt) { c.blinkFrom = now; c.blinkAt = now + 2.2 + (Math.sin(now * 91.7) * .5 + .5) * 3.6; }
    const wink = lids("wink", now - c.winkFrom), blink = lids("blink", now - c.blinkFrom); pose.eyeL *= blink.left; pose.eyeR *= blink.right * wink.right;
    if (wink.happy) { pose.happy = Math.max(pose.happy, wink.happy); pose.smile = 1.15; pose.roll -= .12; }
    if (clock < c.gaze.until && !flying && (c.feeling === "idle" || c.feeling === "greeting")) { pose.lookX = c.gaze.x; pose.lookY = c.gaze.y; pose.yaw = c.gaze.x * .34; pose.pitch = -c.gaze.y * .2; }
    const speed = Math.hypot(c.x.v, c.y.v);
    if (flying) { pose.yaw = Math.max(-.6, Math.min(.6, c.x.v / 700)); pose.pitch = Math.max(-.4, Math.min(.4, c.y.v / 900)); pose.lookX = Math.sign(c.x.v) * Math.min(1, Math.abs(c.x.v) / 260); pose.lookY = -c.y.v / 600; pose.open = Math.max(pose.open, .35); pose.smile = 1.1; pose.roll = -c.x.v / 1500; }
    const P = c.pose; for (const key of KEYS) { const [ks, zs] = FEEL[key] ?? [110, .8]; step(P[key], pose[key], ks, zs, dt); }

    // Stretches along its path at speed, squashes when it stops.
    const long = calm ? 1 : 1 + Math.min(.26, speed / 3000); step(c.stretch, long, 210, .3, dt);
    if (speed > 60) { c.dir.lerp(new THREE.Vector2(c.x.v / speed, -c.y.v / speed), Math.min(1, dt * 12)); c.dir.normalize(); } else if (speed < 20) { c.dir.lerp(new THREE.Vector2(0, 1), Math.min(1, dt * 3)); if (c.dir.lengthSq() > .01) c.dir.normalize(); else c.dir.set(0, 1); }
    const breathe = calm ? 0 : Math.sin(now * 1.7) * .012, squash = Math.max(.74, Math.min(1.32, c.stretch.x + breathe));
    uniforms.uStretch.value.set(c.dir.x, c.dir.y, 0, squash); uniforms.uWobble.value = calm ? .15 : P.wobble.x + Math.min(1.4, speed / 500); uniforms.uGlowUp.value = P.glow.x; uniforms.uSolid.value = slot && !flying ? 0 : 1;
    uniforms.uHead.value.set(P.yaw.x, -P.pitch.x, -P.roll.x); uniforms.uEyes.value.set(P.eyeL.x, P.eyeR.x, P.lookX.x, P.lookY.x); uniforms.uMouth.value.set(P.smile.x, P.mouth.x, Math.max(0, P.open.x), P.wave.x); uniforms.uFace.value.set(P.happy.x, 0);
    if (body.current) body.current.scale.setScalar(Math.max(.2, P.big.x));

    // Two small bubbles keep it company; more orbit while it thinks, trail while it flies and burst when it's happy.
    const mesh = swarm.current, orbit = P.orbit.x; if (flying && !calm && Math.random() < dt * 9) trail(bubbles, c.dir);
    if (mesh) for (let i = 0; i < BUBBLES; i++) {
      const b = bubbles[i]!; let x: number, y: number, zed: number, r: number;
      if (i < 2) { const home = i ? [.98, 1.2, .1] : [.7, 1.0, .16], sway = calm ? 0 : 1, near = slot && c.lapFrom < 0 ? 1 : 0; b.size += (near * (1 - orbit) - b.size) * Math.min(1, dt * 5); x = home[0]! + Math.sin(now * .7 + i * 2) * .05 * sway; y = home[1]! + Math.sin(now * .9 + i) * .06 * sway; zed = .4; r = home[2]! * b.size; }
      else if (i < 8) { const a = now * 1.9 + (i - 2) * Math.PI / 3, tilt = .42; x = Math.cos(a) * 1.3; y = Math.sin(a) * tilt + Math.cos(a) * .24; zed = Math.sin(a) > 0 ? -1.4 : 1.4; r = Math.max(0, orbit) * (.055 + .03 * Math.sin(i * 2.4 + now)); if (b.life > 0) { b.life -= dt; b.p.addScaledVector(b.v, dt); b.v.multiplyScalar(1 - dt * 1.4); b.v.y += dt * .5; if (orbit < .3) { x = b.p.x; y = b.p.y; zed = 1.5; r = b.size * Math.min(1, b.life * 2.4); } } }
      else { b.life -= dt; b.p.addScaledVector(b.v, dt); b.v.multiplyScalar(1 - dt * 1.4); b.v.y += dt * .5; x = b.p.x; y = b.p.y; zed = 1.5; r = b.life > 0 ? b.size * Math.min(1, b.life * 2.4) : 0; }
      matrix.makeScale(r, r, r); matrix.setPosition(x, y, zed); mesh.setMatrixAt(i, matrix);
    }
    if (mesh) mesh.instanceMatrix.needsUpdate = true;

    const float = calm || flying ? 0 : Math.sin(now * 1.25) * (slot ? 5 : 3), hop = P.lift.x + Math.max(0, bounce(now - c.bounceFrom)) * (calm ? 0 : .3), r = Math.max(4, c.size.x), x = c.x.x, y = c.y.x + float - hop * r * 1.6, scale = r * HALF / (BOX / 2);
    el.style.transform = `translate3d(${(x - BOX / 2).toFixed(2)}px,${(y - BOX / 2).toFixed(2)}px,0) scale(${scale.toFixed(4)})`;
    live.at.x = x; live.at.y = y; live.at.r = r;

    // Draw only as many pixels as the size on screen needs, and fewer still if this device can't keep up.
    c.frames++; if (raw > .024 && raw < .2) c.slow++; if (c.frames >= 90) { if (c.slow > 45 && shared.uFine.value > 0) shared.uFine.value = Math.max(0, shared.uFine.value - 1); c.frames = 0; c.slow = 0; }
    const want = Math.max(.4, Math.min(1, Math.ceil(Math.max(scale, radius * HALF / (BOX / 2)) * 5) / 5)) * Math.min(window.devicePixelRatio || 1, shared.uFine.value ? 2 : 1.25); const sharp = gl.getPixelRatio(); if (Math.abs(want - sharp) > .05 && (want > sharp || !flying)) gl.setPixelRatio(want);
  });

  return <>
    <mesh ref={body} material={glass}><sphereGeometry args={[1, 72, 54]} /></mesh>
    <instancedMesh ref={swarm} args={[undefined, droplet, BUBBLES]} frustumCulled={false}><sphereGeometry args={[1, 22, 16]} /></instancedMesh>
  </>;
}
const bounce = (t: number) => t < 0 || t > 1.1 ? 0 : Math.abs(Math.sin(t * 8.5)) * Math.exp(-t * 2.4);
function release(b: Bubble, x: number, y: number, vx: number, vy: number, size: number, life: number) { b.p.set(x, y, 0); b.v.set(vx, vy, 0); b.size = size; b.life = life; }
function burst(list: Bubble[], count: number) { for (let i = 0; i < count; i++) { const a = Math.PI * (.12 + .76 * (i + .5) / count), b = list[2 + i]; if (b) release(b, Math.cos(a) * .8, Math.sin(a) * .8, Math.cos(a) * (1 + (i % 3) * .3), Math.sin(a) * 1.1, .05 + (i * 37 % 5) * .014, 1.1 + (i % 4) * .15); } }
function trail(list: Bubble[], dir: THREE.Vector2) { const b = list.slice(8).find(x => x.life <= 0); if (b) release(b, -dir.x * .95 + (Math.random() - .5) * .4, -dir.y * .95 + (Math.random() - .5) * .4, -dir.x * .7, -dir.y * .7, .05 + Math.random() * .05, .75); }

/** Three.js lives here, so this file is only ever loaded in the browser, and only once the companion is wanted. */
export default function CompanionScene({ box, calm, awake }: { box: RefObject<HTMLDivElement | null>; calm: boolean; awake: boolean }) {
  return <Canvas orthographic camera={{ position: [0, 0, 5], zoom: BOX / (HALF * 2), near: .1, far: 20 }} dpr={1} frameloop={awake ? "always" : "never"} gl={{ alpha: true, antialias: true, powerPreference: "low-power" }} flat linear resize={{ scroll: false, offsetSize: true }} style={{ pointerEvents: "none" }}><Companion box={box} calm={calm} /></Canvas>;
}
