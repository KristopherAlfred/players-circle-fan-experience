import { useEffect, useRef, useState, type MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { createJoinBurst, JOIN_BUBBLE_COUNT, stepJoinBurst, type JoinBubble, type JoinVisualSignal } from "@/lib/fancircle/circleJoinPhysics";

export type JoinTexture = { url: string; contain: boolean };
type LoadedTexture = { texture: THREE.Texture<HTMLImageElement>; contain: boolean };
type BubbleMesh = THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = `
  varying vec2 vUv;
  uniform sampler2D uMap;
  uniform float uHasTexture;
  uniform float uContain;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uVelocity;
  uniform float uHero;
  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float radius = length(p);
    if (radius > 1.0) discard;
    float rim = smoothstep(0.58, 1.0, radius);
    float fresnel = pow(rim, 2.25);
    vec2 normal = p * (1.0 - radius) * 0.055;
    vec2 imageUv = (vUv - 0.5) * mix(1.0, 0.70, uContain) + 0.5 + normal;
    vec4 photo = texture2D(uMap, clamp(imageUv, 0.002, 0.998));
    float hasPhoto = uHasTexture * photo.a;
    vec3 redLight = vec3(0.95, 0.025, 0.09);
    vec3 blueLight = vec3(0.12, 0.48, 1.0);
    float moving = 0.5 + 0.5 * sin(uTime * 0.85 + p.x * 3.4 - p.y * 2.1 + uVelocity * 0.006);
    vec3 optical = mix(redLight, blueLight, moving);
    float highlightA = pow(max(0.0, 1.0 - length(p - vec2(-0.34, 0.43)) * 1.5), 7.0);
    float highlightB = pow(max(0.0, 1.0 - length(p - vec2(0.53, -0.34)) * 2.4), 9.0);
    float topArc = pow(max(0.0, 1.0 - abs(radius - 0.91) * 15.0), 5.0) * max(0.0, p.y + 0.15);
    vec3 glass = vec3(0.035, 0.04, 0.055) + optical * fresnel * 0.58;
    glass += vec3(1.0) * (highlightA * 0.72 + highlightB * 0.28 + topArc * 0.32);
    vec3 color = mix(glass, photo.rgb * 0.88 + optical * fresnel * 0.32 + vec3(highlightA * 0.34), hasPhoto * (1.0 - fresnel * 0.35));
    float alpha = mix(0.13 + fresnel * 0.58 + highlightA * 0.34, 0.94, hasPhoto * (1.0 - fresnel * 0.52));
    alpha += uHero * (highlightA * 0.16 + topArc * 0.12);
    gl_FragColor = vec4(min(color, vec3(1.0)), clamp(alpha, 0.0, 0.98) * uOpacity);
  }
`;

function material(hero = false) {
  return new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uMap: { value: null },
      uHasTexture: { value: 0 },
      uContain: { value: 0 },
      uTime: { value: 0 },
      uOpacity: { value: 1 },
      uVelocity: { value: 0 },
      uHero: { value: hero ? 1 : 0 },
    },
  });
}

function World({ signal, textures, reduced }: { signal: MutableRefObject<JoinVisualSignal>; textures: LoadedTexture[]; reduced: boolean }) {
  const { scene, camera, size } = useThree();
  const world = useRef<{ group: THREE.Group; hero: BubbleMesh; bubbles: BubbleMesh[]; geometry: THREE.PlaneGeometry } | null>(null);
  const particles = useRef<JoinBubble[]>([]);
  const lastBurst = useRef(0);

  useEffect(() => {
    const orthographic = camera as THREE.OrthographicCamera;
    orthographic.left = -size.width / 2;
    orthographic.right = size.width / 2;
    orthographic.top = size.height / 2;
    orthographic.bottom = -size.height / 2;
    orthographic.near = .1;
    orthographic.far = 100;
    orthographic.position.set(0, 0, 10);
    orthographic.updateProjectionMatrix();
  }, [camera, size.height, size.width]);

  useEffect(() => {
    const group = new THREE.Group();
    const geometry = new THREE.PlaneGeometry(2, 2);
    const hero = new THREE.Mesh(geometry, material(true));
    hero.renderOrder = 2;
    group.add(hero);
    const bubbles = Array.from({ length: JOIN_BUBBLE_COUNT }, (_, index) => {
      const mesh = new THREE.Mesh(geometry, material());
      mesh.visible = false;
      mesh.renderOrder = 3 + index;
      group.add(mesh);
      return mesh;
    });
    scene.add(group);
    world.current = { group, hero, bubbles, geometry };
    return () => {
      scene.remove(group);
      hero.material.dispose();
      bubbles.forEach(mesh => mesh.material.dispose());
      geometry.dispose();
      world.current = null;
    };
  }, [scene]);

  useFrame(({ clock }, delta) => {
    const current = world.current;
    if (!current) return;
    const state = signal.current;
    const time = reduced ? 0 : clock.elapsedTime;
    const width = size.width;
    const height = size.height;
    const p = Math.max(0, Math.min(1, state.progress));
    const diameter = Math.min(width * .96, 380);
    const baseRadius = diameter / 2;
    const rise = height * .46 + baseRadius;
    const originX = width / 2 + state.lensX;
    const originY = height * .93 - p * rise;

    if (state.phase === "burst" && lastBurst.current !== state.burstId) {
      lastBurst.current = state.burstId;
      particles.current = createJoinBurst(width, height, originX, originY, textures.length, reduced, 41 + state.burstId);
    }
    if (state.phase === "rest") particles.current = [];

    let remaining = Math.min(delta, .12);
    while (remaining > 0 && particles.current.length) {
      const step = Math.min(.05, remaining);
      stepJoinBurst(particles.current, step, width, height, reduced);
      remaining -= step;
    }

    const hero = current.hero;
    const heroAge = particles.current[0]?.age ?? 0;
    const bursting = state.phase === "burst";
    const heroOpacity = bursting ? Math.max(0, 1 - heroAge * 4.4) : state.phase === "leaving" || state.phase === "done" ? 0 : 1;
    const heroRadius = baseRadius * (1 - p * .54);
    const stretch = reduced ? 0 : Math.min(.22, Math.abs(state.velocity) * .1 + (state.dragging ? p * .12 : 0));
    const idle = reduced || state.dragging || bursting ? 0 : Math.sin(time * 1.1) * 4;
    hero.visible = heroOpacity > .001;
    hero.position.set(originX - width / 2, height / 2 - originY + idle, 0);
    hero.scale.set(heroRadius * (1 + stretch), heroRadius * (1 - stretch * .55), 1);
    hero.material.uniforms.uTime.value = time;
    hero.material.uniforms.uOpacity.value = heroOpacity;
    hero.material.uniforms.uVelocity.value = state.velocity * 100;

    current.bubbles.forEach((mesh, index) => {
      const bubble = particles.current[index];
      if (!bubble || state.phase === "done") { mesh.visible = false; return; }
      const fade = state.phase === "leaving" ? 0 : Math.min(1, bubble.age * 7);
      const elasticity = reduced ? 0 : Math.min(.2, Math.hypot(bubble.vx, bubble.vy) / 2400);
      mesh.visible = fade > 0;
      mesh.position.set(bubble.x - width / 2, height / 2 - bubble.y, 0);
      mesh.scale.set(bubble.radius * (1 + elasticity), bubble.radius * (1 - elasticity * .6), 1);
      mesh.rotation.z = reduced ? 0 : Math.atan2(bubble.vy, bubble.vx) + Math.PI / 2;
      const loaded = bubble.textureIndex >= 0 ? textures[bubble.textureIndex] : undefined;
      mesh.material.uniforms.uMap.value = loaded?.texture ?? null;
      mesh.material.uniforms.uHasTexture.value = loaded ? 1 : 0;
      mesh.material.uniforms.uContain.value = loaded?.contain ? 1 : 0;
      mesh.material.uniforms.uTime.value = time + bubble.seed;
      mesh.material.uniforms.uOpacity.value = fade;
      mesh.material.uniforms.uVelocity.value = Math.hypot(bubble.vx, bubble.vy);
    });
  });
  return null;
}

/** Lazy, client-only R3F surface: the DOM profile stays visible beneath this transparent shader layer. */
export default function CircleJoinScene({ signal, images, reduced }: { signal: MutableRefObject<JoinVisualSignal>; images: JoinTexture[]; reduced: boolean }) {
  const [textures, setTextures] = useState<LoadedTexture[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");
    Promise.all(images.map(async image => {
      try {
        const texture = await loader.loadAsync(image.url);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        return { texture, contain: image.contain };
      } catch {
        return null;
      }
    })).then(loaded => {
      if (!active) { loaded.forEach(item => item?.texture.dispose()); return; }
      setTextures(loaded.filter((item): item is LoadedTexture => item !== null));
    });
    return () => { active = false; };
  }, [images]);

  useEffect(() => () => { textures.forEach(item => item.texture.dispose()); }, [textures]);

  return <div className="fc-join-scene" data-scene-ready={ready ? "true" : undefined} aria-hidden="true">
    <Canvas orthographic dpr={[1, 1.5]} gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }} onCreated={({ gl }) => { gl.setClearColor(0x000000, 0); setReady(true); }}>
      <World signal={signal} textures={textures} reduced={reduced} />
    </Canvas>
  </div>;
}
