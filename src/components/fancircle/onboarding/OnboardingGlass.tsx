import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { glassPalette, RUBY, teamColors } from "@/lib/fancircle/ai/teamColors";
import { lids } from "@/lib/fancircle/ai/companionMotion";
import { bodyFragment, bodyVertex } from "../ai/companionShaders";

/** What the screen tells the glass each frame. Pixels from the top left; `awake` brings the companion's face up. */
export type Glass = { x: number; y: number; r: number; stretch: number; speed: number; glow: number; awake: number; team: string | null; drawn: boolean };

function Body({ glass, calm }: { glass: Glass; calm: boolean }) {
  const { gl, size } = useThree(), mesh = useRef<THREE.Mesh>(null), slow = useRef({ frames: 0, late: 0, clock: 0, woke: -1 });
  const u = useMemo(() => ({ uDeep: { value: new THREE.Vector3(...RUBY.deep) }, uBody: { value: new THREE.Vector3(...RUBY.body) }, uRim: { value: new THREE.Vector3(...RUBY.rim) }, uGlow: { value: new THREE.Vector3(...RUBY.glow) }, uTime: { value: 0 }, uFine: { value: 1 }, uWobble: { value: .4 }, uStretch: { value: new THREE.Vector4(0, 1, 0, 1) }, uGlowUp: { value: .5 }, uSolid: { value: 0 }, uHead: { value: new THREE.Vector3(0, 0, .1) }, uEyes: { value: new THREE.Vector4(1, 1, 0, .15) }, uMouth: { value: new THREE.Vector4(1.1, 1.15, 0, 0) }, uFace: { value: new THREE.Vector2() }, uAwake: { value: 0 } }), []);
  const material = useMemo(() => new THREE.ShaderMaterial({ vertexShader: bodyVertex, fragmentShader: bodyFragment, uniforms: u, transparent: true, toneMapped: false }), [u]);
  useEffect(() => () => material.dispose(), [material]);
  useFrame((_, raw) => {
    const dt = Math.min(raw, .1), m = mesh.current, s = slow.current; if (!m) return; u.uTime.value += calm ? 0 : dt; s.clock += dt;
    m.position.set(glass.x - size.width / 2, size.height / 2 - glass.y, 0); m.scale.setScalar(Math.max(.01, glass.r));
    u.uStretch.value.w = glass.stretch; u.uWobble.value = calm ? .1 : .4 + Math.min(1.3, glass.speed / 900); u.uGlowUp.value = glass.glow;
    if (glass.awake > .5 && s.woke < 0) s.woke = s.clock; if (glass.awake < .5) s.woke = -1;
    const w = lids("wink", s.woke < 0 ? 9 : s.clock - s.woke - .9), ease = 1 - Math.exp(-dt * 6); u.uAwake.value += (glass.awake - u.uAwake.value) * ease; u.uEyes.value.set(w.left, w.right, 0, .15); u.uFace.value.x = w.happy;
    const p = glassPalette(teamColors(glass.team)), glide = 1 - Math.exp(-dt * 3); for (const [to, from] of [[u.uDeep, p.deep], [u.uBody, p.body], [u.uRim, p.rim], [u.uGlow, p.glow]] as const) { to.value.x += (from[0] - to.value.x) * glide; to.value.y += (from[1] - to.value.y) * glide; to.value.z += (from[2] - to.value.z) * glide; }
    // A device that can't keep up gets simpler glass, then fewer pixels.
    s.frames++; if (raw > .024 && raw < .3) s.late++; if (s.frames >= 50) { if (s.late > 25) { if (u.uFine.value) u.uFine.value = 0; else if (gl.getPixelRatio() > 1) gl.setPixelRatio(Math.max(1, gl.getPixelRatio() - .5)); } s.frames = 0; s.late = 0; }
    glass.drawn = true;
  });
  return <mesh ref={mesh} material={material} frustumCulled={false}><sphereGeometry args={[1, 96, 72]} /></mesh>;
}
/** The glass itself. Loaded on its own because it brings three.js; until then a drawn version stands in the same place. */
export default function OnboardingGlass({ glass, calm }: { glass: Glass; calm: boolean }) {
  return <Canvas orthographic camera={{ position: [0, 0, 1000], zoom: 1, near: .1, far: 4000 }} dpr={[1, 2]} gl={{ alpha: true, antialias: true }} flat linear resize={{ scroll: false, offsetSize: true }} style={{ pointerEvents: "none" }}><Body glass={glass} calm={calm} /></Canvas>;
}
