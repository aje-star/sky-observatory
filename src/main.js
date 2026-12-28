import * as THREE from 'three';

const $ = (id) => document.getElementById(id);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('app').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xffffff, 50, 200);
const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 600);
const CX = 0, CZ = -8, HR = 9, HH = 1.6;
const hillY = (x, z) => { const d = Math.hypot(x - CX, z - CZ) / HR; return d < 1 ? HH * Math.sqrt(1 - d * d) : 0; };
camera.position.set(0, 1.6, 14);

let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const soft = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 1 });
const WHITE = new THREE.Color(0xffffff);
const GB = new THREE.Color(0xbfe8b0);
const HB = new THREE.Color(0xcdeeb8);
const WARM = new THREE.Color(0xffe2a8);

function glowTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.35, 'rgba(255,255,255,0.4)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const GT = glowTex();
const glowMat = (col, op) => new THREE.SpriteMaterial({ map: GT, color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });

const hemi = new THREE.HemisphereLight(0xffffff, 0xb8e0c8, 0.9);
const sunL = new THREE.DirectionalLight(0xffffff, 1);
sunL.castShadow = true;
sunL.shadow.mapSize.set(2048, 2048);
const sc = sunL.shadow.camera;
sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 1; sc.far = 500;
sunL.shadow.bias = -0.0005;
sunL.shadow.normalBias = 0.05;
scene.add(hemi, sunL);

const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform vec3 top; uniform vec3 hor; varying vec3 vP;
void main(){ float h = clamp(vP.y, 0.0, 1.0); gl_FragColor = vec4(mix(hor, top, pow(h, 0.5)), 1.0);
#include <colorspace_fragment>
}`,
});
scene.add(new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), skyMat));
const sunM = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 16), new THREE.MeshBasicMaterial({ color: 0xfff1c9, fog: false }));
const moonM = new THREE.Mesh(new THREE.SphereGeometry(7, 24, 16), new THREE.MeshBasicMaterial({ color: 0xf4f0ff, fog: false }));
const sunG = new THREE.Sprite(glowMat(0xffd9a0, 0.7));
sunG.scale.setScalar(110);
const moonG = new THREE.Sprite(glowMat(0xcfd8ff, 0.5));
moonG.scale.setScalar(70);
scene.add(sunM, moonM, sunG, moonG);

const groundMat = soft(0xbfe8b0);
const hillMat = soft(0xcdeeb8);
const ground = new THREE.Mesh(new THREE.CircleGeometry(90, 48), groundMat);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);
const hill = new THREE.Mesh(new THREE.SphereGeometry(HR, 32, 16), hillMat);
hill.scale.y = HH / HR;
hill.position.set(CX, 0, CZ);
scene.add(hill);
for (let i = 0; i < 10; i++) {
  const a = (i / 10) * Math.PI * 2 + rnd(), r = 60 + rnd() * 20, s = 14 + rnd() * 8;
  const h = new THREE.Mesh(new THREE.SphereGeometry(s, 20, 10), soft(pick([0xc4ecc0, 0xd6f0c0, 0xbfe3d4])));
  h.scale.y = 0.4;
  h.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
  scene.add(h);
}

const obs = new THREE.Group();
obs.position.set(CX, HH, CZ);
const add = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); obs.add(o); return o; };
add(new THREE.CylinderGeometry(2.4, 2.7, 2.6, 24), soft(0xfff4e6), 0, 1.3, 0);
add(new THREE.SphereGeometry(2.55, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), soft(0xc9b6f2), 0, 2.6, 0);
add(new THREE.TorusGeometry(2.55, 0.12, 8, 32), soft(0xffd3e0), 0, 2.6, 0).rotation.x = Math.PI / 2;
add(new THREE.BoxGeometry(1, 1.7, 0.12), soft(0xf7a8b8), 0, 0.85, 2.62);
const win = add(new THREE.SphereGeometry(0.35, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffe9a8 }), 1.5, 1.6, 2.0);
win.scale.z = 0.3;
const winG = new THREE.Sprite(glowMat(0xffe0a0, 0));
winG.scale.setScalar(2.4);
winG.position.set(1.5, 1.6, 2.3);
obs.add(winG);
add(new THREE.CylinderGeometry(0.05, 0.3, 1.4, 6), soft(0xb9a0f2), 4.2, 0.7, 2.2);
add(new THREE.CylinderGeometry(0.15, 0.25, 2.2, 10), soft(0xf6a6c8), 4.2, 1.9, 2.2).rotation.z = -0.8;
scene.add(obs);

const lamps = [];
for (const [x, z] of [[-3, 5], [3, 5], [-7, 10], [7, 10]]) {
  const y0 = hillY(x, z);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.4, 8), soft(0xb9a0f2));
  pole.position.set(x, y0 + 1.2, z);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffe9a8 }));
  bulb.position.set(x, y0 + 2.5, z);
  const gl = new THREE.Sprite(glowMat(0xffe0a0, 0));
  gl.scale.setScalar(2.6);
  gl.position.copy(bulb.position);
  const pl = new THREE.PointLight(0xffd9a0, 0, 14);
  pl.position.copy(bulb.position);
  scene.add(pole, bulb, pl, gl);
  lamps.push({ pl, bulb, gl });
}

const TREE = [0xa8e6cf, 0xffd3e0, 0xc9b6f2, 0xbfe8a8, 0xffe8b0];
for (let i = 0; i < 36; i++) {
  let x, z;
  do { const a = rnd() * Math.PI * 2, r = 14 + rnd() * 36; x = Math.cos(a) * r; z = Math.sin(a) * r; } while (Math.hypot(x - CX, z - CZ) < 12);
  const s = 0.8 + rnd() * 0.9, c = pick(TREE);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15 * s, 0.22 * s, 1.4 * s, 8), soft(0xe7c9a9));
  trunk.position.set(x, 0.7 * s, z);
  const crown = new THREE.Mesh(new THREE.SphereGeometry(1.2 * s, 16, 12), soft(c));
  crown.position.set(x, 2.1 * s, z);
  const crown2 = new THREE.Mesh(new THREE.SphereGeometry(0.8 * s, 16, 12), soft(c));
  crown2.position.set(x + 0.7 * s, 2.6 * s, z + 0.3 * s);
  scene.add(trunk, crown, crown2);
}

const FL = new THREE.InstancedMesh(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshStandardMaterial({ roughness: 1 }), 220);
const m4 = new THREE.Matrix4(), cc = new THREE.Color();
for (let i = 0; i < 220; i++) {
  const a = rnd() * Math.PI * 2, r = 3 + rnd() * 38, x = Math.cos(a) * r, z = Math.sin(a) * r;
  m4.setPosition(x, hillY(x, z) + 0.12, z);
  FL.setMatrixAt(i, m4);
  FL.setColorAt(i, cc.setHex(pick([0xffd3e0, 0xfff1a8, 0xffffff, 0xc9b6f2, 0xffb8a8])));
}
scene.add(FL);

scene.traverse((o) => {
  if (o.isMesh && o.material && o.material.isMeshStandardMaterial) { o.castShadow = true; o.receiveShadow = true; }
});
FL.castShadow = false;
ground.castShadow = false;
hill.castShadow = false;

const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, fog: false });
const clouds = [];
for (let i = 0; i < 9; i++) {
  const g = new THREE.Group();
  for (let j = 0; j < 5; j++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(3 + rnd() * 2.5, 12, 8), cloudMat);
    s.position.set((j - 2) * 3.2, rnd() * 1.5, rnd() * 2);
    s.scale.y = 0.6;
    g.add(s);
  }
  const a = rnd() * Math.PI * 2, r = 70 + rnd() * 60;
  g.position.set(Math.cos(a) * r, 28 + rnd() * 20, Math.sin(a) * r);
  g.scale.setScalar(1.3 + rnd());
  scene.add(g);
  clouds.push(g);
}

const sp = [];
for (let i = 0; i < 600; i++) {
  const u = rnd() * Math.PI * 2, v = Math.acos(rnd() * 0.95 + 0.05);
  sp.push(Math.cos(u) * Math.sin(v) * 350, Math.cos(v) * 350, Math.sin(u) * Math.sin(v) * 350);
}
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 3.2, map: GT, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
scene.add(new THREE.Points(starGeo, starMat));

const FF = 60, ffPos = new Float32Array(FF * 3), ffSeed = [];
for (let i = 0; i < FF; i++) ffSeed.push([rnd() * 6.28, 4 + rnd() * 22, 0.6 + rnd() * 2.4, rnd() * 6.28]);
const ffGeo = new THREE.BufferGeometry();
ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
const ffMat = new THREE.PointsMaterial({ color: 0xfff3a0, size: 0.45, map: GT, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
scene.add(new THREE.Points(ffGeo, ffMat));

const PN = 140, pPos = new Float32Array(PN * 3), pSeed = [];
for (let i = 0; i < PN; i++) pSeed.push([(rnd() - 0.5) * 50, rnd() * 14, (rnd() - 0.5) * 50, 0.5 + rnd() * 0.9, rnd() * 6.28]);
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
const pMat = new THREE.PointsMaterial({ color: 0xffc4dc, size: 0.55, map: GT, transparent: true, opacity: 0, depthWrite: false });
const petals = new THREE.Points(pGeo, pMat);
petals.frustumCulled = false;
scene.add(petals);

const ssGeo = new THREE.BufferGeometry();
ssGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
const ssMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, fog: false });
const ssLine = new THREE.Line(ssGeo, ssMat);
ssLine.frustumCulled = false;
scene.add(ssLine);
const ss = { life: 0, next: 3, p: new THREE.Vector3(), d: new THREE.Vector3() };

const K = [
  [0, '#2b2f66', '#5b5aa0', '깊은 밤'], [5, '#55528f', '#f2b5c9', '새벽 라벤더'], [6.5, '#f7b7a3', '#ffe0b8', '해돋이 살구색'],
  [9, '#8fd0f5', '#d8f1ff', '아침 하늘색'], [15, '#7cc4f2', '#cdeeff', '맑은 오후'], [18, '#f59db0', '#ffd2a1', '퇴근길 살구색'],
  [19.5, '#7a6ab8', '#f0a6c8', '보랏빛 해질녘'], [21, '#2f3270', '#6a62a8', '밤 남색'], [24, '#2b2f66', '#5b5aa0', '깊은 밤'],
].map(([t, a, b, n]) => ({ t, a: new THREE.Color(a), b: new THREE.Color(b), n }));

function skyAt(h) {
  for (let i = 0; i < K.length - 1; i++) {
    const p = K[i], q = K[i + 1];
    if (h >= p.t && h <= q.t) {
      const k = (h - p.t) / (q.t - p.t);
      return { top: p.a.clone().lerp(q.a, k), hor: p.b.clone().lerp(q.b, k), name: k < 0.5 ? p.n : q.n };
    }
  }
  return { top: K[0].a.clone(), hor: K[0].b.clone(), name: K[0].n };
}

const nightAt = (h) => (h < 5 ? 1 : h < 6.5 ? 1 - (h - 5) / 1.5 : h < 19 ? 0 : h < 21 ? (h - 19) / 2 : 1);

const timeEl = $('time');
let cur = { hex: '#ffffff', name: '' };
let dayV = 1, nightV = 0;
function applyTime() {
  const h = parseFloat(timeEl.value);
  const s = skyAt(h);
  skyMat.uniforms.top.value.copy(s.top);
  skyMat.uniforms.hor.value.copy(s.hor);
  scene.fog.color.copy(s.hor);
  const ang = ((h - 6) / 13) * Math.PI;
  const day = THREE.MathUtils.clamp(Math.sin(ang), 0, 1);
  const night = nightAt(h);
  dayV = day; nightV = night;
  const haze = THREE.MathUtils.clamp(1 - day * 1.6, 0, 1) * (1 - night);
  scene.fog.far = 210 - 80 * haze;
  scene.fog.near = 50 - 25 * haze;
  const sx = -Math.cos(ang) * 170, sy = Math.sin(ang) * 130, sz = -120;
  sunM.position.set(sx, sy, sz);
  moonM.position.set(-sx, -sy, sz);
  sunG.position.copy(sunM.position);
  moonG.position.copy(moonM.position);
  sunM.visible = sy > -8;
  moonM.visible = -sy > -8;
  sunG.visible = sy > -12;
  moonG.visible = -sy > -12;
  sunG.material.color.copy(s.hor).lerp(WARM, 0.5);
  sunG.material.opacity = 0.3 + 0.35 * haze + 0.15 * day;
  moonG.material.opacity = 0.2 + 0.3 * night;
  if (sy > 0) sunL.position.set(sx, sy, sz); else sunL.position.set(-sx, -sy, sz);
  sunL.color.copy(s.hor).lerp(WHITE, 0.75);
  sunL.intensity = sy > 0 ? 0.2 + day * 0.9 : 0.25;
  hemi.color.copy(s.hor).lerp(WHITE, 0.5);
  hemi.groundColor.set(0xb8e0c8).lerp(s.hor, 0.35);
  hemi.intensity = 0.55 + day * 0.5;
  groundMat.color.copy(GB).lerp(s.hor, 0.18 + 0.22 * (1 - day));
  hillMat.color.copy(HB).lerp(s.hor, 0.18 + 0.22 * (1 - day));
  starMat.opacity = night;
  ffMat.opacity = night * 0.8;
  pMat.opacity = day * 0.9;
  cloudMat.color.copy(s.hor).lerp(WHITE, 0.55 + 0.3 * day).multiplyScalar(1 - 0.45 * night);
  for (const l of lamps) { l.pl.intensity = night * 14; l.bulb.visible = night > 0.2; l.gl.material.opacity = night * 0.55; }
  win.visible = night > 0.2;
  winG.material.opacity = night * 0.6;
  const hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
  $('clock').textContent = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
  const mid = s.top.clone().lerp(s.hor, 0.5);
  cur = { hex: '#' + mid.getHexString(), name: s.name };
  $('swatch').style.background = cur.hex;
  $('skyname').textContent = cur.name;
  $('skyhex').textContent = cur.hex;
}
timeEl.addEventListener('input', applyTime);
applyTime();

let dex = [];
try { dex = JSON.parse(localStorage.getItem('skydex') || '[]'); } catch (e) { dex = []; }
function renderDex() {
  $('dex').innerHTML = dex.map((d) => '<span class="chip" title="' + d.name + '" style="background:' + d.hex + '"></span>').join('');
  $('dexn').textContent = dex.length;
}
renderDex();
$('rec').addEventListener('click', () => {
  if (dex.some((d) => d.name === cur.name)) {
    $('msg').textContent = '이미 모은 하늘이에요: ' + cur.name;
  } else {
    dex.push({ name: cur.name, hex: cur.hex });
    try { localStorage.setItem('skydex', JSON.stringify(dex)); } catch (e) {}
    $('msg').textContent = '도감에 새 하늘이 등록됐어요: ' + cur.name;
    renderDex();
  }
});
let playing = false;
$('play').addEventListener('click', () => {
  playing = !playing;
  $('play').textContent = playing ? '멈추기 ■' : '타임랩스 ▶';
});

const keys = {};
window.addEventListener('keydown', (e) => { keys[e.code] = true; });
window.addEventListener('keyup', (e) => { keys[e.code] = false; });
let yaw = 0, pitch = 0, dragging = false, lx = 0, ly = 0;
renderer.domElement.addEventListener('pointerdown', (e) => { dragging = true; lx = e.clientX; ly = e.clientY; });
window.addEventListener('pointerup', () => { dragging = false; });
window.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  yaw -= (e.clientX - lx) * 0.005;
  pitch = THREE.MathUtils.clamp(pitch - (e.clientY - ly) * 0.005, -1.2, 1.2);
  lx = e.clientX; ly = e.clientY;
});

const clock = new THREE.Clock();
function loop() {
  const dt = Math.min(clock.getDelta(), 0.1), t = clock.elapsedTime;
  if (playing) {
    let v = parseFloat(timeEl.value) + dt * 1.2;
    if (v > 24) v -= 24;
    timeEl.value = v;
    applyTime();
  }
  const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
  const s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  const sin = Math.sin(yaw), cos = Math.cos(yaw);
  camera.position.x += (-sin * f + cos * s) * 5 * dt;
  camera.position.z += (-cos * f - sin * s) * 5 * dt;
  const r = Math.hypot(camera.position.x, camera.position.z);
  if (r > 55) { camera.position.x *= 55 / r; camera.position.z *= 55 / r; }
  camera.position.y = 1.6 + hillY(camera.position.x, camera.position.z);
  camera.rotation.set(pitch, yaw, 0, 'YXZ');
  for (const c of clouds) { c.position.x += dt * 0.8; if (c.position.x > 140) c.position.x = -140; }
  starMat.size = 3.2 + Math.sin(t * 2) * 0.5;
  for (let i = 0; i < FF; i++) {
    const q = ffSeed[i], a = q[0] + t * 0.15;
    ffPos[i * 3] = Math.cos(a) * q[1];
    ffPos[i * 3 + 1] = q[2] + Math.sin(t + q[3]) * 0.3;
    ffPos[i * 3 + 2] = Math.sin(a) * q[1];
  }
  ffGeo.attributes.position.needsUpdate = true;
  ffMat.size = 0.4 + Math.sin(t * 3) * 0.1;
  if (dayV > 0.05) {
    for (let i = 0; i < PN; i++) {
      const q = pSeed[i];
      q[1] -= q[3] * dt;
      q[0] += (Math.sin(t * 0.8 + q[4]) * 0.6 + 0.4) * dt;
      if (q[1] < 0) { q[1] = 14; q[0] = (Math.random() - 0.5) * 50; q[2] = (Math.random() - 0.5) * 50; }
      pPos[i * 3] = q[0]; pPos[i * 3 + 1] = q[1]; pPos[i * 3 + 2] = q[2];
    }
    pGeo.attributes.position.needsUpdate = true;
    petals.position.set(camera.position.x, 0, camera.position.z);
  }
  if (nightV > 0.5) {
    ss.next -= dt;
    if (ss.next < 0 && ss.life <= 0) {
      ss.life = 0.9;
      ss.next = 4 + Math.random() * 6;
      ss.p.set((Math.random() - 0.5) * 260, 150 + Math.random() * 90, -200 - Math.random() * 60);
      ss.d.set(1, -0.45, 0).normalize();
    }
  }
  if (ss.life > 0) {
    ss.life -= dt;
    const k = 1 - Math.max(ss.life, 0) / 0.9;
    const head = ss.p.clone().addScaledVector(ss.d, k * 120);
    const tail = head.clone().addScaledVector(ss.d, -25);
    const a = ssGeo.attributes.position.array;
    a[0] = head.x; a[1] = head.y; a[2] = head.z;
    a[3] = tail.x; a[4] = tail.y; a[5] = tail.z;
    ssGeo.attributes.position.needsUpdate = true;
    ssMat.opacity = Math.sin(k * Math.PI);
  } else {
    ssMat.opacity = 0;
  }
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
loop();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
