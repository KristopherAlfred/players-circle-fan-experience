import * as THREE from 'three';
import surface from '@/assets/cinematic-intro/earth-surface.jpg.asset.json';
import lights from '@/assets/cinematic-intro/earth-city-lights.png.asset.json';
import { progress, smooth } from '@/lib/fancircle/cinematicTimeline';

export function createCinematicScene(host: HTMLElement, low: boolean) {
  const css = getComputedStyle(host);
  const color = (token: string) => {
    const c = document.createElement('canvas').getContext('2d');
    if (!c) return new THREE.Color();
    c.fillStyle = css.getPropertyValue(token).trim(); c.fillRect(0, 0, 1, 1);
    const p = c.getImageData(0, 0, 1, 1).data;
    return new THREE.Color((p[0] ?? 0) / 255, (p[1] ?? 0) / 255, (p[2] ?? 0) / 255).convertSRGBToLinear();
  };
  const red = color('--cine-energy'), white = color('--cine-light'), blue = color('--cine-atmosphere');
  const glowCanvas = document.createElement('canvas'); glowCanvas.width = 64; glowCanvas.height = 64;
  const glowContext = glowCanvas.getContext('2d');
  if (glowContext) { const gradient = glowContext.createRadialGradient(32, 32, 0, 32, 32, 32); gradient.addColorStop(0, css.getPropertyValue('--cine-light').trim()); gradient.addColorStop(.12, css.getPropertyValue('--cine-energy').trim()); gradient.addColorStop(1, 'transparent'); glowContext.fillStyle = gradient; glowContext.fillRect(0, 0, 64, 64); }
  const glowTexture = new THREE.CanvasTexture(glowCanvas);
  const renderer = new THREE.WebGLRenderer({ antialias: !low, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, low ? 1 : 1.5));
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, .1, 120);
  const globe = new THREE.Group(); scene.add(globe);
  const loader = new THREE.TextureLoader();
  const day = loader.load(surface.url); day.colorSpace = THREE.SRGBColorSpace;
  const night = loader.load(lights.url); night.colorSpace = THREE.SRGBColorSpace;
  const earth = new THREE.Mesh(new THREE.SphereGeometry(2.5, low ? 40 : 72, 40), new THREE.MeshPhongMaterial({ map: day, emissiveMap: night, emissive: white, emissiveIntensity: 1.2, shininess: 18 }));
  globe.add(earth);
  const atmosphere = new THREE.Mesh(new THREE.SphereGeometry(2.54, 48, 32), new THREE.ShaderMaterial({ transparent: true, side: THREE.BackSide, uniforms: { glow: { value: blue } }, vertexShader: 'varying vec3 n; varying vec3 v; void main(){n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform vec3 glow;varying vec3 n;varying vec3 v;void main(){float a=pow(1.-abs(dot(n,v)),3.);gl_FragColor=vec4(glow,a*.75);}' })); globe.add(atmosphere);
  scene.add(new THREE.AmbientLight(blue, .4));
  const sun = new THREE.DirectionalLight(white, 2.5); sun.position.set(-4, 3, 4); scene.add(sun);
  const starGeo = new THREE.BufferGeometry(); const starPositions = [];
  for (let i = 0; i < 450; i++) starPositions.push(Math.sin(i * 133.7) * 35, Math.cos(i * 41.9) * 22, -20 - (i % 30));
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: white, size: .035, transparent: true, opacity: .65 })); scene.add(stars);
  const point = (lat: number, lon: number) => new THREE.Vector3(Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)).multiplyScalar(2.52);
  const cities = [[.65,-.75],[.8,.1],[.35,.9],[-.5,.25],[.15,-.4],[.7,1.4],[-.6,-.8],[.25,.25]].map(([lat, lon]) => point(lat ?? 0, lon ?? 0));
  const arcs = cities.map((a, i) => {
    const b = cities[(i + 3) % cities.length] ?? a;
    const mid = a.clone().add(b).normalize().multiplyScalar(3.35);
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    const geometry = new THREE.BufferGeometry().setFromPoints(curve.getPoints(90));
    const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color: red, transparent: true, opacity: .9 }));
    const lead = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); lead.scale.setScalar(.26);
    const pulse = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); pulse.position.copy(b);
    globe.add(line, lead, pulse); return { line, lead, pulse, curve };
  });
  const stadium = new THREE.Group(); scene.add(stadium);
  const stadiumFog = new THREE.FogExp2(color('--cine-black'), .027);
  const field = new THREE.Mesh(new THREE.PlaneGeometry(13, 20), new THREE.MeshStandardMaterial({ color: color('--cine-field'), roughness: .8 })); field.rotation.x = -Math.PI / 2; stadium.add(field);
  const marking = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(12, 19)), new THREE.LineBasicMaterial({ color: white })); marking.rotation.x = -Math.PI / 2; marking.position.y = .02; stadium.add(marking);
  const count = low ? 700 : 1800;
  const silhouette = new THREE.MeshStandardMaterial({ color: color('--cine-crowd'), roughness: 1 });
  const bodies = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.13, .3, 2, 5), silhouette, count);
  const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(.105, 6, 5), silhouette, count);
  const arms = new THREE.InstancedMesh(new THREE.CylinderGeometry(.04, .05, .48, 4), silhouette, count * 2);
  stadium.add(bodies, heads, arms); const dummy = new THREE.Object3D();
  const people = Array.from({ length: count }, (_, i) => { const theta = (i % 100) / 100 * Math.PI * 2; const row = Math.floor(i / 100); return { x: Math.sin(theta) * (8 + row * .27), z: Math.cos(theta) * (12 + row * .3), y: row * .22 + .35, phase: i * 1.79 }; });
  const lamps: THREE.PointLight[] = [];
  for (let i = 0; i < 8; i++) { const theta = i / 8 * Math.PI * 2; const lamp = new THREE.PointLight(i % 2 ? red : white, 6, 30, 1.4); lamp.position.set(Math.sin(theta) * 11, 5, Math.cos(theta) * 15); stadium.add(lamp); lamps.push(lamp); const bulb = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); bulb.scale.setScalar(1.5); bulb.position.copy(lamp.position); stadium.add(bulb); }
  const particleGeo = new THREE.BufferGeometry(); const particles = [];
  for (let i = 0; i < 300; i++) particles.push(Math.sin(i * 7.3) * 12, 2 + (i % 25) * .16, Math.cos(i * 5.7) * 14);
  particleGeo.setAttribute('position', new THREE.Float32BufferAttribute(particles, 3));
  const confetti = new THREE.Points(particleGeo, new THREE.PointsMaterial({ color: red, size: .035, transparent: true, opacity: .65 })); stadium.add(confetti);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, .006, 4, 150), new THREE.MeshBasicMaterial({ color: red })); rim.rotation.x = -Math.PI / 2; rim.scale.set(11, 16, 1); rim.position.y = 4.5; stadium.add(rim);
  const resize = () => { const { width, height } = host.getBoundingClientRect(); renderer.setSize(width, height); camera.aspect = width / height; camera.updateProjectionMatrix(); }; const observer = new ResizeObserver(resize); observer.observe(host); resize();
  return {
    draw(t: number) {
      globe.visible = t < 3.55; stadium.visible = t >= 3.1 && t < 5.55; stars.visible = t < 3.3;
      scene.fog = t >= 3.55 ? stadiumFog : null;
      sun.intensity = t < 3.55 ? 2.5 : .12;
      if (t < 3.55) {
        const rise = smooth(progress(t, 0, 1.5)); const dive = smooth(progress(t, 3, 3.55));
        globe.position.y = -.8 + rise * .65; globe.rotation.y = -.5 + t * .075; globe.rotation.z = -.12;
        const framing = camera.aspect < .8 ? 5 : 0;
        camera.position.set(dive * 1.1, .6 + dive, 8.7 + framing - rise * .8 - dive * (4.5 + framing)); camera.lookAt(0, -.1, 0);
        arcs.forEach((a, i) => { const p = progress(t, 1.5 + i * .12, 2.05 + i * .12); a.line.geometry.setDrawRange(0, Math.floor(p * 91)); a.lead.visible = p > 0 && p < 1; a.lead.position.copy(a.curve.getPoint(p)); a.pulse.visible = p > .98; a.pulse.scale.setScalar(.36 + Math.sin(t * 13 + i) * .08); });
      } else {
        const enter = smooth(progress(t, 3.5, 4.5)); const pull = smooth(progress(t, 5, 5.5));
        camera.position.set(Math.sin(t * .7) * 1.5, 6 - enter * 3 + pull * 4, 8 - enter * 3 + pull * 2); camera.lookAt(0, 2.6, -12);
        confetti.rotation.y = t * .05; confetti.position.y = Math.sin(t) * .3;
        people.forEach((p, i) => { const wave = Math.sin(t * 8 + p.phase); dummy.position.set(p.x, p.y + Math.max(0, wave) * .1, p.z); dummy.rotation.set(0, -Math.atan2(p.x, p.z), wave * .07); dummy.scale.setScalar(1); dummy.updateMatrix(); bodies.setMatrixAt(i, dummy.matrix); dummy.position.y += .38; dummy.updateMatrix(); heads.setMatrixAt(i, dummy.matrix); for (let side = 0; side < 2; side++) { dummy.position.set(p.x + (side ? .16 : -.16), p.y + .35 + wave * .06, p.z); dummy.rotation.z = (side ? 1 : -1) * (.5 + wave * .6); dummy.updateMatrix(); arms.setMatrixAt(i * 2 + side, dummy.matrix); } });
        bodies.instanceMatrix.needsUpdate = true; heads.instanceMatrix.needsUpdate = true; arms.instanceMatrix.needsUpdate = true;
        lamps.forEach((l, i) => { l.intensity = (i % 2 ? 8 + 6 * Math.sin(t * 9 + i) : 8) * progress(t, 3.35 + i * .045, 3.6 + i * .045); });
      }
      renderer.render(scene, camera);
    },
    dispose() { observer.disconnect(); scene.traverse(object => { if (object instanceof THREE.Mesh || object instanceof THREE.Line || object instanceof THREE.Points) { object.geometry.dispose(); const materials = Array.isArray(object.material) ? object.material : [object.material]; materials.forEach(m => m.dispose()); } }); day.dispose(); night.dispose(); glowTexture.dispose(); renderer.dispose(); renderer.domElement.remove(); }
  };
}
